package accounts_test

import (
	"errors"
	"testing"

	"github.com/carsblock/api/internal/domain/access"
)

func TestOwnerChangesWhatARoleMayDoAndItAppliesAtOnce(t *testing.T) {
	service, _, owner := setup(t)
	_, invite, err := service.Invite(ctx, owner, "Нурлан", "+996555000001", access.Driver)
	if err != nil {
		t.Fatal(err)
	}
	session, err := service.AcceptInvite(ctx, invite, "driver-pass")
	if err != nil {
		t.Fatal(err)
	}
	if _, err := service.SetRolePermissions(ctx, owner, access.Driver, []access.Permission{access.SeePrices}); err != nil {
		t.Fatal(err)
	}
	// Та же сессия, без повторного входа.
	me, err := service.Authenticate(ctx, session)
	if err != nil || !me.Actor.Can(access.SeePrices) {
		t.Fatalf("%v %v", me.Actor.Permissions(), err)
	}
	if _, err := service.SetRolePermissions(ctx, me.Actor, access.Driver, nil); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("a driver changed permissions: %v", err)
	}
	if _, err := service.RolePermissions(ctx, me.Actor); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("a driver read permissions: %v", err)
	}
	roles, err := service.RolePermissions(ctx, owner)
	if err != nil || len(roles[access.Driver]) != 1 || len(roles[access.Logist]) != 7 {
		t.Errorf("%v %v", roles, err)
	}
}

func TestDashboardLayoutBelongsToThePerson(t *testing.T) {
	service, _, owner := setup(t)
	if layout, err := service.Dashboard(ctx, owner); err != nil || layout != nil {
		t.Fatalf("default is nil: %v %v", layout, err)
	}
	if err := service.SetDashboard(ctx, owner, []string{"map", "summary"}); err != nil {
		t.Fatal(err)
	}
	layout, err := service.Dashboard(ctx, owner)
	if err != nil || len(layout) != 2 || layout[0] != "map" {
		t.Fatalf("%v %v", layout, err)
	}
	// Все виджеты можно убрать: это не то же самое, что раскладка по умолчанию.
	if err := service.SetDashboard(ctx, owner, []string{}); err != nil {
		t.Fatal(err)
	}
	if layout, _ := service.Dashboard(ctx, owner); layout == nil || len(layout) != 0 {
		t.Errorf("empty: %#v", layout)
	}
	for _, bad := range [][]string{{"nope"}, {"map", "map"}} {
		if err := service.SetDashboard(ctx, owner, bad); err == nil {
			t.Errorf("%v accepted", bad)
		}
	}
}
