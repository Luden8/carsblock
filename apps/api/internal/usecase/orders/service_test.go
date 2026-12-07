package orders_test

import (
	"context"
	"errors"
	"testing"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
)

func draft() order.Draft {
	return order.Draft{
		ClientName: "ИП Асанов", Vehicle: "Lexus GX 470", Origin: "Алматы", Destination: "Ош",
		Price: order.Money{AmountMinor: 100, Currency: "KGS"},
	}
}

func TestCreateAssignsIDAndNumber(t *testing.T) {
	service := orders.NewService(memory.NewOrders())
	ctx := context.Background()

	first, err := service.Create(ctx, "a", draft())
	if err != nil {
		t.Fatal(err)
	}
	second, _ := service.Create(ctx, "a", draft())

	if first.ID == "" || first.ID == second.ID {
		t.Errorf("ids: %q %q", first.ID, second.ID)
	}
	if first.Number != 1 || second.Number != 2 {
		t.Errorf("numbers: %d %d", first.Number, second.Number)
	}
}

func TestChangeStatus(t *testing.T) {
	service := orders.NewService(memory.NewOrders())
	ctx := context.Background()
	created, _ := service.Create(ctx, "a", draft())

	got, err := service.ChangeStatus(ctx, "a", created.ID, order.StatusAssigned)
	if err != nil || got.Status != order.StatusAssigned {
		t.Fatalf("got %v %v", got.Status, err)
	}

	_, err = service.ChangeStatus(ctx, "a", created.ID, order.StatusDelivered)
	if !errors.Is(err, order.ErrForbiddenTransition) {
		t.Errorf("want ErrForbiddenTransition, got %v", err)
	}
}

func TestOtherTenantCannotChangeStatus(t *testing.T) {
	service := orders.NewService(memory.NewOrders())
	ctx := context.Background()
	created, _ := service.Create(ctx, "a", draft())

	_, err := service.ChangeStatus(ctx, "b", created.ID, order.StatusAssigned)
	if !errors.Is(err, order.ErrNotFound) {
		t.Errorf("want ErrNotFound, got %v", err)
	}
}
