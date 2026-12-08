package orders_test

import (
	"context"
	"errors"
	"slices"
	"testing"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
)

var (
	ctx    = context.Background()
	owner  = access.Actor{UserID: "u-owner", CompanyID: "a", Role: access.Owner}
	logist = access.Actor{UserID: "u-logist", CompanyID: "a", Role: access.Logist}
	driver = access.Actor{UserID: "u-driver", CompanyID: "a", Role: access.Driver}
	second = access.Actor{UserID: "u-driver-2", CompanyID: "a", Role: access.Driver}
	alien  = access.Actor{UserID: "u-alien", CompanyID: "b", Role: access.Owner}
)

type drivers map[string]string

func (d drivers) DriverName(_ context.Context, companyID, userID string) (string, error) {
	if name, ok := d[companyID+"/"+userID]; ok {
		return name, nil
	}
	return "", access.ErrMemberNotFound
}

func service() *orders.Service {
	return orders.NewService(memory.NewOrders(), drivers{"a/u-driver": "Нурлан", "a/u-driver-2": "Эрлан", "b/u-b": "Чужой"})
}

func draft() order.Draft {
	return order.Draft{
		ClientName: "ИП Асанов", Vehicle: "Lexus GX 470", Origin: "Алматы", Destination: "Ош",
		Price: order.Money{AmountMinor: 100, Currency: "KGS"},
	}
}

func TestCreate(t *testing.T) {
	s := service()
	first, err := s.Create(ctx, logist, draft())
	if err != nil {
		t.Fatal(err)
	}
	next, _ := s.Create(ctx, owner, draft())
	if first.ID == "" || first.ID == next.ID || first.Number != 1 || next.Number != 2 {
		t.Errorf("%+v %+v", first, next)
	}
	if _, err := s.Create(ctx, driver, draft()); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("driver creates: %v", err)
	}
}

func TestDriverSeesOnlyAssignedOrders(t *testing.T) {
	s := service()
	mine, _ := s.Create(ctx, logist, draft())
	s.Create(ctx, logist, draft())
	if _, err := s.AssignDriver(ctx, logist, mine.ID, driver.UserID); err != nil {
		t.Fatal(err)
	}

	list, _ := s.List(ctx, driver, "")
	if len(list) != 1 || list[0].ID != mine.ID || list[0].DriverName != "Нурлан" {
		t.Errorf("driver list: %+v", list)
	}
	if all, _ := s.List(ctx, logist, ""); len(all) != 2 {
		t.Errorf("logist list: %d", len(all))
	}
	if _, err := s.Get(ctx, second, mine.ID); !errors.Is(err, order.ErrNotFound) {
		t.Errorf("other driver: %v", err)
	}
	if _, err := s.ChangeStatus(ctx, second, mine.ID, order.StatusInTransit); !errors.Is(err, order.ErrNotFound) {
		t.Errorf("other driver changes: %v", err)
	}
}

func TestAssignment(t *testing.T) {
	s := service()
	o, _ := s.Create(ctx, logist, draft())

	// «Назначена» получается только назначением водителя.
	if _, err := s.ChangeStatus(ctx, logist, o.ID, order.StatusAssigned); !errors.Is(err, order.ErrForbiddenTransition) {
		t.Errorf("assign without driver: %v", err)
	}
	var invalid *order.ValidationError
	for _, id := range []string{"u-b", logist.UserID, ""} {
		if _, err := s.AssignDriver(ctx, logist, o.ID, id); !errors.As(err, &invalid) {
			t.Errorf("assign %q: %v", id, err)
		}
	}
	got, err := s.AssignDriver(ctx, logist, o.ID, driver.UserID)
	if err != nil || got.Status != order.StatusAssigned || got.DriverID != driver.UserID {
		t.Fatalf("%+v %v", got, err)
	}
	if got, err = s.AssignDriver(ctx, owner, o.ID, second.UserID); err != nil || got.DriverName != "Эрлан" {
		t.Errorf("reassign: %+v %v", got, err)
	}
	if _, err := s.AssignDriver(ctx, second, o.ID, driver.UserID); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("driver assigns: %v", err)
	}
	if _, err := s.AssignDriver(ctx, alien, o.ID, "u-b"); !errors.Is(err, order.ErrNotFound) {
		t.Errorf("other company: %v", err)
	}
	s.ChangeStatus(ctx, second, o.ID, order.StatusInTransit)
	if _, err := s.AssignDriver(ctx, logist, o.ID, driver.UserID); !errors.Is(err, order.ErrForbiddenTransition) {
		t.Errorf("assign in transit: %v", err)
	}
}

func TestDriverMovesOwnOrderButCannotCancel(t *testing.T) {
	s := service()
	o, _ := s.Create(ctx, logist, draft())
	o, _ = s.AssignDriver(ctx, logist, o.ID, driver.UserID)

	if got := o.TransitionsFor(driver); !slices.Equal(got, []order.Status{order.StatusInTransit}) {
		t.Errorf("driver transitions: %v", got)
	}
	if _, err := s.ChangeStatus(ctx, driver, o.ID, order.StatusCancelled); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("driver cancels: %v", err)
	}
	for _, to := range []order.Status{order.StatusInTransit, order.StatusDelivered} {
		if got, err := s.ChangeStatus(ctx, driver, o.ID, to); err != nil || got.Status != to {
			t.Fatalf("%s: %v", to, err)
		}
	}
}
