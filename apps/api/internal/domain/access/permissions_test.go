package access_test

import (
	"errors"
	"slices"
	"testing"

	"github.com/carsblock/api/internal/domain/access"
)

func TestCompanySettingsReplaceRoleDefaults(t *testing.T) {
	driver := access.Actor{Role: access.Driver, Granted: []access.Permission{access.SeeAllOrders}}
	if !driver.Can(access.SeeAllOrders) || driver.Can(access.SeePrices) {
		t.Errorf("%v", driver.Permissions())
	}
	logist := access.Actor{Role: access.Logist, Granted: []access.Permission{}}
	if logist.Can(access.CreateOrders) {
		t.Error("an empty setting must take everything away")
	}
}

func TestOwnerCannotBeRestricted(t *testing.T) {
	owner := access.Actor{Role: access.Owner, Granted: []access.Permission{}}
	if !owner.Can(access.ManageMembers) || !owner.Can(access.SeePrices) {
		t.Errorf("%v", owner.Permissions())
	}
}

func TestConfiguringAddsWhatAPermissionNeeds(t *testing.T) {
	got, err := access.Configure(access.Logist, []access.Permission{access.CreateOrders})
	want := []access.Permission{access.SeeAllOrders, access.CreateOrders, access.SeePrices}
	if err != nil || !slices.Equal(got, want) {
		t.Fatalf("%v %v", got, err)
	}
}

func TestSomeThingsStayWithTheOwner(t *testing.T) {
	// Иначе логист с этим правом сделал бы себя владельцем.
	if _, err := access.Configure(access.Logist, []access.Permission{access.ManageMembers}); !errors.Is(err, access.ErrUnknownPermission) {
		t.Errorf("members:manage: %v", err)
	}
	if _, err := access.Configure(access.Owner, nil); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("owner: %v", err)
	}
	if _, err := access.Configure(access.Driver, []access.Permission{"everything"}); !errors.Is(err, access.ErrUnknownPermission) {
		t.Errorf("unknown: %v", err)
	}
}
