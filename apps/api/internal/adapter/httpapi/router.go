// Package httpapi translates HTTP to use cases. The contract is packages/contracts/openapi.yaml.
package httpapi

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
)

const maxBody = 64 << 10

type Services struct {
	Orders   *orders.Service
	Accounts *accounts.Service
	Places   *places.Service
	Budgets  *budgets.Service
}

type handler struct {
	Services
	log *slog.Logger
}

type apiError struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

// NewRouter builds the API. A nil logger disables logging.
func NewRouter(services Services, log *slog.Logger) http.Handler {
	if log == nil {
		log = slog.New(slog.DiscardHandler)
	}
	h := &handler{Services: services, log: log}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) })

	// The only routes open without a session.
	mux.HandleFunc("POST /api/v1/auth/login", h.login)
	mux.HandleFunc("POST /api/v1/auth/invite", h.acceptInvite)

	for pattern, next := range map[string]signedFunc{
		"POST /api/v1/auth/logout":         h.logout,
		"GET /api/v1/auth/me":              h.me,
		"GET /api/v1/places":               h.searchPlaces,
		"GET /api/v1/orders":               h.listOrders,
		"POST /api/v1/orders":              h.createOrder,
		"GET /api/v1/orders/{id}":          h.getOrder,
		"POST /api/v1/orders/{id}/status":  h.changeStatus,
		"POST /api/v1/orders/{id}/driver":  h.assignDriver,
		"GET /api/v1/drivers":              h.drivers,
		"GET /api/v1/members":              h.members,
		"POST /api/v1/members":             h.invite,
		"POST /api/v1/members/{id}":        h.updateMember,
		"POST /api/v1/members/{id}/invite": h.reissueInvite,
		"GET /api/v1/roles":                h.roles,
		"POST /api/v1/roles/{role}":        h.setRole,
		"GET /api/v1/orders/{id}/budget":   h.budget,
		"POST /api/v1/orders/{id}/budget":  h.saveBudget,
		"GET /api/v1/planner":              h.planner,
		"GET /api/v1/tariffs":              h.tariffs,
		"POST /api/v1/tariffs":             h.saveTariff,
		"POST /api/v1/rates":               h.saveRates,
		"GET /api/v1/dashboard":            h.dashboard,
		"POST /api/v1/dashboard":           h.setDashboard,
	} {
		mux.Handle(pattern, h.signed(next))
	}
	return h.logged(mux)
}

type signedFunc func(w http.ResponseWriter, r *http.Request, me accounts.Principal)

func bearer(r *http.Request) string {
	token, ok := strings.CutPrefix(r.Header.Get("Authorization"), "Bearer ")
	if !ok {
		return ""
	}
	return token
}

// signed resolves the session. The company and the role come from it, never from the request.
func (h *handler) signed(next signedFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		me, err := h.Accounts.Authenticate(r.Context(), bearer(r))
		if err != nil {
			h.fail(w, r, err)
			return
		}
		next(w, r, me)
	})
}

type failure struct {
	err    error
	status int
	code   string
	fields map[string]string
}

var failures = []failure{
	{err: access.ErrUnauthenticated, status: http.StatusUnauthorized, code: "unauthorized"},
	{err: access.ErrBadCredentials, status: http.StatusUnauthorized, code: "bad_credentials"},
	{err: access.ErrForbidden, status: http.StatusForbidden, code: "forbidden"},
	{err: access.ErrTooManyAttempts, status: http.StatusTooManyRequests, code: "too_many_attempts"},
	{err: access.ErrInviteInvalid, status: http.StatusGone, code: "invite_invalid"},
	{err: access.ErrMemberNotFound, status: http.StatusNotFound, code: "not_found"},
	{err: access.ErrLoginTaken, status: 422, code: "validation", fields: map[string]string{"login": "taken"}},
	{err: access.ErrWeakPassword, status: 422, code: "validation", fields: map[string]string{"password": order.Invalid}},
	{err: accounts.ErrBadLogin, status: 422, code: "validation", fields: map[string]string{"login": order.Invalid}},
	{err: accounts.ErrBadName, status: 422, code: "validation", fields: map[string]string{"name": order.Invalid}},
	{err: access.ErrUnknownPermission, status: 422, code: "validation", fields: map[string]string{"permissions": order.Invalid}},
	{err: accounts.ErrBadLayout, status: 422, code: "validation", fields: map[string]string{"widgets": order.Invalid}},
	{err: order.ErrNotFound, status: http.StatusNotFound, code: "not_found"},
	{err: order.ErrForbiddenTransition, status: http.StatusConflict, code: "forbidden_transition"},
	{err: order.ErrConflict, status: http.StatusConflict, code: "conflict"},
}

func (h *handler) fail(w http.ResponseWriter, r *http.Request, err error) {
	var invalid *order.ValidationError
	if errors.As(err, &invalid) {
		reply(w, 422, apiError{Code: "validation", Message: invalid.Error(), Fields: invalid.Fields})
		return
	}
	for _, f := range failures {
		if errors.Is(err, f.err) {
			reply(w, f.status, apiError{Code: f.code, Message: f.err.Error(), Fields: f.fields})
			return
		}
	}
	// Details go to the log only, never to the client.
	h.log.ErrorContext(r.Context(), "request failed", "path", r.URL.Path, "error", err)
	reply(w, http.StatusInternalServerError, apiError{Code: "internal", Message: "internal error"})
}

func decode(w http.ResponseWriter, r *http.Request, into any) bool {
	decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, maxBody))
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(into); err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			reply(w, http.StatusRequestEntityTooLarge, apiError{Code: "too_large", Message: "request body is too large"})
			return false
		}
		reply(w, http.StatusBadRequest, apiError{Code: "bad_request", Message: "malformed JSON"})
		return false
	}
	return true
}

func reply(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (s *statusRecorder) WriteHeader(status int) {
	s.status = status
	s.ResponseWriter.WriteHeader(status)
}

func (h *handler) logged(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start, recorder := time.Now(), &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(recorder, r)
		h.log.InfoContext(r.Context(), "request", "method", r.Method, "path", r.URL.Path,
			"status", recorder.status, "duration", time.Since(start))
	})
}
