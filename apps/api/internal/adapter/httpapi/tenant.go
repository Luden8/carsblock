package httpapi

import (
	"net/http"

	"github.com/google/uuid"
)

// TenantResolver decides which company a request belongs to. Real authentication will implement it.
type TenantResolver interface {
	Resolve(r *http.Request) (tenantID string, ok bool)
}

// DevHeaderTenants trusts X-Tenant-ID. It is only for local development: anyone can send any id.
type DevHeaderTenants struct{}

func (DevHeaderTenants) Resolve(r *http.Request) (string, bool) {
	id, err := uuid.Parse(r.Header.Get("X-Tenant-ID"))
	if err != nil {
		return "", false
	}
	return id.String(), true
}

// DenyAll is used outside development until authentication exists.
type DenyAll struct{}

func (DenyAll) Resolve(*http.Request) (string, bool) { return "", false }
