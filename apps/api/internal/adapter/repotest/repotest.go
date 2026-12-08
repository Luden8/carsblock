// Package repotest holds the behaviour every orders.Repository must satisfy.
package repotest

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/google/uuid"
)

func Run(t *testing.T, newRepo func(t *testing.T) orders.Repository) {
	ctx := context.Background()
	make := func(tenant string, at time.Time) order.Order {
		o, err := order.New(uuid.NewString(), tenant, order.Draft{
			ClientName: "ИП Асанов", Vehicle: "Lexus", VIN: "UZJ120-1", Origin: "Алматы", OriginPlaceID: "1526384", Destination: "Ош", DestinationPlaceID: "1527534",
			Price: order.Money{AmountMinor: 100, Currency: "KGS"},
		}, at)
		if err != nil {
			t.Fatal(err)
		}
		return o
	}
	base := time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)

	t.Run("stores and returns an order", func(t *testing.T) {
		repo, tenant := newRepo(t), uuid.NewString()
		saved, err := repo.Create(ctx, make(tenant, base))
		if err != nil {
			t.Fatal(err)
		}
		got, err := repo.Get(ctx, tenant, saved.ID)
		if err != nil {
			t.Fatal(err)
		}
		got.CreatedAt = got.CreatedAt.UTC()
		if got != saved {
			t.Errorf("got %+v, want %+v", got, saved)
		}
	})

	t.Run("numbers orders per tenant", func(t *testing.T) {
		repo, a, b := newRepo(t), uuid.NewString(), uuid.NewString()
		a1, _ := repo.Create(ctx, make(a, base))
		a2, _ := repo.Create(ctx, make(a, base))
		b1, _ := repo.Create(ctx, make(b, base))
		if a1.Number != 1 || a2.Number != 2 || b1.Number != 1 {
			t.Errorf("numbers: %d %d %d", a1.Number, a2.Number, b1.Number)
		}
	})

	t.Run("lists newest first, filtered by tenant and status", func(t *testing.T) {
		repo, a, b := newRepo(t), uuid.NewString(), uuid.NewString()
		old, _ := repo.Create(ctx, make(a, base))
		fresh, _ := repo.Create(ctx, make(a, base.Add(time.Hour)))
		repo.Create(ctx, make(b, base))

		all, err := repo.List(ctx, a, orders.Filter{})
		if err != nil {
			t.Fatal(err)
		}
		if len(all) != 2 || all[0].ID != fresh.ID || all[1].ID != old.ID {
			t.Fatalf("unexpected list: %+v", all)
		}
		delivered, _ := repo.List(ctx, a, orders.Filter{Status: order.StatusDelivered})
		if delivered == nil || len(delivered) != 0 {
			t.Errorf("want empty non-nil slice, got %#v", delivered)
		}
	})

	t.Run("hides orders of another tenant", func(t *testing.T) {
		repo, a, b := newRepo(t), uuid.NewString(), uuid.NewString()
		saved, _ := repo.Create(ctx, make(a, base))

		if _, err := repo.Get(ctx, b, saved.ID); !errors.Is(err, order.ErrNotFound) {
			t.Errorf("Get: %v", err)
		}
		err := repo.UpdateStatus(ctx, b, saved.ID, order.StatusNew, order.StatusCancelled)
		if !errors.Is(err, order.ErrConflict) {
			t.Errorf("UpdateStatus: %v", err)
		}
		if got, _ := repo.Get(ctx, a, saved.ID); got.Status != order.StatusNew {
			t.Errorf("status changed by another tenant: %s", got.Status)
		}
	})

	t.Run("rejects an update based on a stale status", func(t *testing.T) {
		repo, a := newRepo(t), uuid.NewString()
		saved, _ := repo.Create(ctx, make(a, base))
		if err := repo.UpdateStatus(ctx, a, saved.ID, order.StatusNew, order.StatusAssigned); err != nil {
			t.Fatal(err)
		}
		err := repo.UpdateStatus(ctx, a, saved.ID, order.StatusNew, order.StatusCancelled)
		if !errors.Is(err, order.ErrConflict) {
			t.Errorf("want ErrConflict, got %v", err)
		}
	})

	t.Run("assigns a driver and filters by driver", func(t *testing.T) {
		repo, a, driver := newRepo(t), uuid.NewString(), uuid.NewString()
		mine, _ := repo.Create(ctx, make(a, base))
		repo.Create(ctx, make(a, base))

		err := repo.Assign(ctx, uuid.NewString(), mine.ID, order.StatusNew, driver, "Нурлан")
		if !errors.Is(err, order.ErrConflict) {
			t.Errorf("another tenant: %v", err)
		}
		if err := repo.Assign(ctx, a, mine.ID, order.StatusNew, driver, "Нурлан"); err != nil {
			t.Fatal(err)
		}
		if err := repo.Assign(ctx, a, mine.ID, order.StatusNew, driver, "Нурлан"); !errors.Is(err, order.ErrConflict) {
			t.Errorf("stale status: %v", err)
		}
		list, err := repo.List(ctx, a, orders.Filter{DriverID: driver})
		if err != nil || len(list) != 1 || list[0].ID != mine.ID || list[0].DriverName != "Нурлан" ||
			list[0].Status != order.StatusAssigned {
			t.Errorf("%+v %v", list, err)
		}
	})

	t.Run("unknown id is not found", func(t *testing.T) {
		repo := newRepo(t)
		for _, id := range []string{uuid.NewString(), "not-a-uuid"} {
			if _, err := repo.Get(ctx, uuid.NewString(), id); !errors.Is(err, order.ErrNotFound) {
				t.Errorf("Get(%q): %v", id, err)
			}
		}
	})
}
