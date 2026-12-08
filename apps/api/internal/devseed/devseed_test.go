package devseed_test

import (
	"context"
	"testing"
	"time"

	"github.com/carsblock/api/internal/adapter/geonames"
	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/adapter/password"
	"github.com/carsblock/api/internal/devseed"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
)

// Демо-аккаунты из README должны входить с настоящим хешированием.
func TestDemoAccountsWork(t *testing.T) {
	ctx := context.Background()
	cities, err := geonames.Load()
	if err != nil {
		t.Fatal(err)
	}
	people := accounts.NewService(memory.NewAccounts(), password.NewArgon2id(), time.Now)
	transport := orders.NewService(memory.NewOrders(), people)
	forecasts := budgets.NewService(memory.NewBudgets(), transport, places.NewService(cities), time.Now)
	if err := devseed.Run(ctx, people, transport, forecasts); err != nil {
		t.Fatal(err)
	}
	for login, visible := range map[string]int{"owner@demo.test": 12, "logist@demo.test": 12, "+996555000001": 4, "+996555000002": 4, "other@demo.test": 0} {
		token, err := people.Login(ctx, login, devseed.Password)
		if err != nil {
			t.Fatalf("%s: %v", login, err)
		}
		me, _ := people.Authenticate(ctx, token)
		list, err := transport.List(ctx, me.Actor, "")
		if err != nil || len(list) != visible {
			t.Errorf("%s sees %d, want %d (%v)", login, len(list), visible, err)
		}
		if login != "owner@demo.test" {
			continue
		}
		// У каждой демо-заявки должна быть заполнена смета из тарифа и прибыль не в минусе.
		for _, o := range list {
			view, err := forecasts.Budget(ctx, me.Actor, o.ID)
			if err != nil || len(view.Plan.Lines) == 0 || view.Forecast.Margin.AmountMinor <= 0 {
				t.Errorf("%s → %s: %+v %v", o.Origin, o.Destination, view.Forecast, err)
			}
		}
		// В демо должен быть виден каждый этап перевозки.
		seen := map[order.Status]int{}
		for _, o := range list {
			seen[o.Status]++
			// Без точек заявка не появится на карте.
			for _, id := range []string{o.OriginPlaceID, o.DestinationPlaceID} {
				if _, ok := cities.ByID(id); !ok {
					t.Errorf("%s → %s: unknown place %q", o.Origin, o.Destination, id)
				}
			}
		}
		for _, status := range []order.Status{order.StatusNew, order.StatusAssigned, order.StatusInTransit, order.StatusDelivered, order.StatusCancelled} {
			if seen[status] == 0 {
				t.Errorf("no demo order in status %s", status)
			}
		}
	}
}
