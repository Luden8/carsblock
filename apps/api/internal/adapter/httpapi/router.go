// Package httpapi translates HTTP to use cases. The contract is packages/contracts/openapi.yaml.
package httpapi

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"time"

	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
)

const maxBody = 64 << 10

type handler struct {
	orders  *orders.Service
	places  *places.Service
	tenants TenantResolver
	log     *slog.Logger
}

type money struct {
	AmountMinor int64  `json:"amountMinor"`
	Currency    string `json:"currency"`
}

type newOrder struct {
	ClientName  string `json:"clientName"`
	Vehicle     string `json:"vehicle"`
	VIN         string `json:"vin,omitempty"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`

	OriginPlaceID      string `json:"originPlaceId,omitempty"`
	DestinationPlaceID string `json:"destinationPlaceId,omitempty"`

	Price money `json:"price"`
}

type orderView struct {
	ID     string `json:"id"`
	Number int64  `json:"number"`
	newOrder
	Status             order.Status   `json:"status"`
	AllowedTransitions []order.Status `json:"allowedTransitions"`
	CreatedAt          time.Time      `json:"createdAt"`
}

type apiError struct {
	Code    string            `json:"code"`
	Message string            `json:"message"`
	Fields  map[string]string `json:"fields,omitempty"`
}

func view(o order.Order) orderView {
	return orderView{
		ID:     o.ID,
		Number: o.Number,
		newOrder: newOrder{
			ClientName: o.ClientName, Vehicle: o.Vehicle, VIN: o.VIN, Origin: o.Origin, Destination: o.Destination,
			OriginPlaceID: o.OriginPlaceID, DestinationPlaceID: o.DestinationPlaceID,
			Price: money{AmountMinor: o.Price.AmountMinor, Currency: o.Price.Currency},
		},
		Status:             o.Status,
		AllowedTransitions: o.Status.Next(),
		CreatedAt:          o.CreatedAt,
	}
}

// NewRouter builds the API. A nil logger disables logging.
func NewRouter(service *orders.Service, suggest *places.Service, tenants TenantResolver, log *slog.Logger) http.Handler {
	if log == nil {
		log = slog.New(slog.DiscardHandler)
	}
	h := &handler{orders: service, places: suggest, tenants: tenants, log: log}
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) { w.WriteHeader(http.StatusOK) })
	mux.Handle("GET /api/v1/places", h.scoped(h.searchPlaces))
	mux.Handle("GET /api/v1/orders", h.scoped(h.list))
	mux.Handle("POST /api/v1/orders", h.scoped(h.create))
	mux.Handle("GET /api/v1/orders/{id}", h.scoped(h.get))
	mux.Handle("POST /api/v1/orders/{id}/status", h.scoped(h.changeStatus))
	return h.logged(mux)
}

type scopedFunc func(w http.ResponseWriter, r *http.Request, tenantID string)

func (h *handler) scoped(next scopedFunc) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		tenantID, ok := h.tenants.Resolve(r)
		if !ok {
			reply(w, http.StatusUnauthorized, apiError{Code: "unauthorized", Message: "authentication required"})
			return
		}
		next(w, r, tenantID)
	})
}

type placeView struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	CountryCode string  `json:"countryCode"`
	Lat         float64 `json:"lat"`
	Lon         float64 `json:"lon"`
}

func (h *handler) searchPlaces(w http.ResponseWriter, r *http.Request, _ string) {
	found := h.places.Search(r.URL.Query().Get("q"), r.URL.Query().Get("lang"))
	items := make([]placeView, 0, len(found))
	for _, p := range found {
		items = append(items, placeView(p))
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

func (h *handler) list(w http.ResponseWriter, r *http.Request, tenantID string) {
	status := order.Status(r.URL.Query().Get("status"))
	if status != "" && !status.Valid() {
		reply(w, http.StatusBadRequest, apiError{Code: "bad_request", Message: "unknown status"})
		return
	}
	found, err := h.orders.List(r.Context(), tenantID, status)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := make([]orderView, 0, len(found))
	for _, o := range found {
		items = append(items, view(o))
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

func (h *handler) create(w http.ResponseWriter, r *http.Request, tenantID string) {
	var body newOrder
	if !decode(w, r, &body) {
		return
	}
	created, err := h.orders.Create(r.Context(), tenantID, order.Draft{
		ClientName: body.ClientName, Vehicle: body.Vehicle, VIN: body.VIN, Origin: body.Origin,
		Destination:   body.Destination,
		OriginPlaceID: body.OriginPlaceID, DestinationPlaceID: body.DestinationPlaceID,
		Price: order.Money{AmountMinor: body.Price.AmountMinor, Currency: body.Price.Currency},
	})
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusCreated, view(created))
}

func (h *handler) get(w http.ResponseWriter, r *http.Request, tenantID string) {
	found, err := h.orders.Get(r.Context(), tenantID, r.PathValue("id"))
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, view(found))
}

func (h *handler) changeStatus(w http.ResponseWriter, r *http.Request, tenantID string) {
	var body struct {
		Status order.Status `json:"status"`
	}
	if !decode(w, r, &body) {
		return
	}
	changed, err := h.orders.ChangeStatus(r.Context(), tenantID, r.PathValue("id"), body.Status)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, view(changed))
}

func (h *handler) fail(w http.ResponseWriter, r *http.Request, err error) {
	var invalid *order.ValidationError
	switch {
	case errors.As(err, &invalid):
		reply(w, http.StatusUnprocessableEntity, apiError{Code: "validation", Message: invalid.Error(), Fields: invalid.Fields})
	case errors.Is(err, order.ErrNotFound):
		reply(w, http.StatusNotFound, apiError{Code: "not_found", Message: "order not found"})
	case errors.Is(err, order.ErrForbiddenTransition):
		reply(w, http.StatusConflict, apiError{Code: "forbidden_transition", Message: "status transition is not allowed"})
	case errors.Is(err, order.ErrConflict):
		reply(w, http.StatusConflict, apiError{Code: "conflict", Message: "order was changed concurrently"})
	default:
		// Details go to the log only, never to the client.
		h.log.ErrorContext(r.Context(), "request failed", "path", r.URL.Path, "error", err)
		reply(w, http.StatusInternalServerError, apiError{Code: "internal", Message: "internal error"})
	}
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
