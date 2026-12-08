package httpapi

import (
	"net/http"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
)

type session struct {
	Token string `json:"token"`
}

func (h *handler) login(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Login    string `json:"login"`
		Password string `json:"password"`
	}
	if !decode(w, r, &body) {
		return
	}
	token, err := h.Accounts.Login(r.Context(), body.Login, body.Password)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, session{token})
}

func (h *handler) acceptInvite(w http.ResponseWriter, r *http.Request) {
	var body struct {
		Token    string `json:"token"`
		Password string `json:"password"`
	}
	if !decode(w, r, &body) {
		return
	}
	token, err := h.Accounts.AcceptInvite(r.Context(), body.Token, body.Password)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, session{token})
}

func (h *handler) logout(w http.ResponseWriter, r *http.Request, _ accounts.Principal) {
	if err := h.Accounts.Logout(r.Context(), bearer(r)); err != nil {
		h.fail(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

type named struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

func (h *handler) me(w http.ResponseWriter, _ *http.Request, me accounts.Principal) {
	reply(w, http.StatusOK, map[string]any{
		"user":        named{me.Actor.UserID, me.Name},
		"company":     named{me.Actor.CompanyID, me.Company},
		"role":        me.Actor.Role,
		"permissions": me.Actor.Role.Permissions(),
	})
}

type memberView struct {
	ID      string      `json:"id"`
	Name    string      `json:"name"`
	Login   string      `json:"login"`
	Role    access.Role `json:"role"`
	Active  bool        `json:"active"`
	Pending bool        `json:"pending"`
}

func viewMember(m access.Member) memberView {
	return memberView{ID: m.UserID, Name: m.Name, Login: m.Login, Role: m.Role, Active: m.Active, Pending: m.Pending}
}

func (h *handler) members(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	found, err := h.Accounts.Members(r.Context(), me.Actor)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := make([]memberView, 0, len(found))
	for _, m := range found {
		items = append(items, viewMember(m))
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

// drivers returns only names: a logist does not need phone numbers to assign.
func (h *handler) drivers(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	found, err := h.Accounts.Drivers(r.Context(), me.Actor)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := make([]named, 0, len(found))
	for _, m := range found {
		items = append(items, named{m.UserID, m.Name})
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

func (h *handler) invite(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Name  string      `json:"name"`
		Login string      `json:"login"`
		Role  access.Role `json:"role"`
	}
	if !decode(w, r, &body) {
		return
	}
	member, token, err := h.Accounts.Invite(r.Context(), me.Actor, body.Name, body.Login, body.Role)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusCreated, map[string]any{"member": viewMember(member), "inviteToken": token})
}

func (h *handler) reissueInvite(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	token, err := h.Accounts.ReissueInvite(r.Context(), me.Actor, r.PathValue("id"))
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, map[string]any{"inviteToken": token})
}

func (h *handler) updateMember(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Role   *access.Role `json:"role"`
		Active *bool        `json:"active"`
	}
	if !decode(w, r, &body) {
		return
	}
	if err := h.Accounts.Update(r.Context(), me.Actor, r.PathValue("id"), body.Role, body.Active); err != nil {
		h.fail(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
