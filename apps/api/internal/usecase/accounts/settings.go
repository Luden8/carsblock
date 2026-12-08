package accounts

import (
	"context"
	"errors"
	"slices"

	"github.com/carsblock/api/internal/domain/access"
)

// Widgets are the dashboard blocks the web app knows how to draw.
var Widgets = []string{"summary", "unassigned", "map", "recent", "drivers", "revenue"}

var ErrBadLayout = errors.New("unknown or repeated dashboard widget")

// RolePermissions returns what each configurable role may do in the actor's company.
func (s *Service) RolePermissions(ctx context.Context, actor access.Actor) (map[access.Role][]access.Permission, error) {
	if !actor.Can(access.ManageMembers) {
		return nil, access.ErrForbidden
	}
	changed, err := s.store.RolePermissions(ctx, actor.CompanyID)
	if err != nil {
		return nil, err
	}
	result := map[access.Role][]access.Permission{}
	for _, role := range []access.Role{access.Logist, access.Driver} {
		if permissions, ok := changed[role]; ok {
			result[role] = permissions
		} else {
			result[role] = role.Permissions()
		}
	}
	return result, nil
}

// SetRolePermissions takes effect on the next request of everyone with that role.
func (s *Service) SetRolePermissions(ctx context.Context, actor access.Actor, role access.Role, wanted []access.Permission) ([]access.Permission, error) {
	if !actor.Can(access.ManageMembers) {
		return nil, access.ErrForbidden
	}
	permissions, err := access.Configure(role, wanted)
	if err != nil {
		return nil, err
	}
	return permissions, s.store.SetRolePermissions(ctx, actor.CompanyID, role, permissions)
}

func (s *Service) Dashboard(ctx context.Context, actor access.Actor) ([]string, error) {
	return s.store.Dashboard(ctx, actor.CompanyID, actor.UserID)
}

func (s *Service) SetDashboard(ctx context.Context, actor access.Actor, widgets []string) error {
	seen := map[string]bool{}
	for _, widget := range widgets {
		if seen[widget] || !slices.Contains(Widgets, widget) {
			return ErrBadLayout
		}
		seen[widget] = true
	}
	return s.store.SetDashboard(ctx, actor.CompanyID, actor.UserID, append([]string{}, widgets...))
}
