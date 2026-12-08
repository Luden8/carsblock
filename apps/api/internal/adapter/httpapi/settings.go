package httpapi

import (
	"net/http"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
)

type roleView struct {
	Role        access.Role         `json:"role"`
	Permissions []access.Permission `json:"permissions"`
	Editable    bool                `json:"editable"`
}

func (h *handler) roles(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	found, err := h.Accounts.RolePermissions(r.Context(), me.Actor)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := []roleView{{Role: access.Owner, Permissions: access.Owner.Permissions()}}
	for _, role := range []access.Role{access.Logist, access.Driver} {
		items = append(items, roleView{Role: role, Permissions: found[role], Editable: true})
	}
	reply(w, http.StatusOK, map[string]any{"permissions": access.Configurable, "roles": items})
}

func (h *handler) setRole(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Permissions []access.Permission `json:"permissions"`
	}
	if !decode(w, r, &body) {
		return
	}
	role := access.Role(r.PathValue("role"))
	saved, err := h.Accounts.SetRolePermissions(r.Context(), me.Actor, role, body.Permissions)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, roleView{Role: role, Permissions: saved, Editable: true})
}

func (h *handler) dashboard(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	widgets, err := h.Accounts.Dashboard(r.Context(), me.Actor)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	// null means "not arranged yet", an empty list means "everything hidden".
	reply(w, http.StatusOK, map[string]any{"widgets": widgets})
}

func (h *handler) setDashboard(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Widgets []string `json:"widgets"`
	}
	if !decode(w, r, &body) {
		return
	}
	if err := h.Accounts.SetDashboard(r.Context(), me.Actor, body.Widgets); err != nil {
		h.fail(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
