package budgets_test

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/domain/place"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
)

type cities map[string]string // id → country

func (c cities) Find(id string) (place.Place, bool) {
	country, ok := c[id]
	return place.Place{ID: id, CountryCode: country}, ok
}

type noDrivers struct{}

func (noDrivers) DriverName(context.Context, string, string) (string, error) {
	return "", access.ErrMemberNotFound
}

var (
	owner  = access.Actor{UserID: "o", CompanyID: "c1", Role: access.Owner}
	logist = access.Actor{UserID: "l", CompanyID: "c1", Role: access.Logist}
	driver = access.Actor{UserID: "d", CompanyID: "c1", Role: access.Driver}
	alien  = access.Actor{UserID: "a", CompanyID: "c2", Role: access.Owner}
)

func setup(t *testing.T) (*budgets.Service, string) {
	t.Helper()
	transport := orders.NewService(memory.NewOrders(), noDrivers{})
	o, err := transport.Create(context.Background(), owner, order.Draft{
		ClientName: "ИП", Vehicle: "Camry", Origin: "Дубай", Destination: "Бишкек", OriginPlaceID: "1", DestinationPlaceID: "2",
		Price: order.Money{AmountMinor: 300_000, Currency: "USD"},
	})
	if err != nil {
		t.Fatal(err)
	}
	service := budgets.NewService(memory.NewBudgets(), transport, cities{"1": "AE", "2": "KG"},
		func() time.Time { return time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC) })
	return service, o.ID
}

var freight = []budget.Line{{Kind: budget.Freight, Title: "Автовоз", Amount: order.Money{AmountMinor: 100_000, Currency: "USD"}}}

func TestUnsavedBudgetComesFromTheTariff(t *testing.T) {
	ctx := context.Background()
	service, id := setup(t)
	if err := service.SaveTariff(ctx, owner, budget.Tariff{From: "AE", To: "KG", Lines: freight}); err != nil {
		t.Fatal(err)
	}

	got, err := service.Budget(ctx, logist, id)

	if err != nil || got.Saved || len(got.Plan.Lines) != 1 || got.Forecast.Margin.AmountMinor != 200_000 {
		t.Fatalf("%+v %v", got, err)
	}
}

func TestSavedBudgetNoLongerFollowsTheTariff(t *testing.T) {
	ctx := context.Background()
	service, id := setup(t)
	if _, err := service.Save(ctx, logist, id, budget.Plan{}); err != nil {
		t.Fatal(err)
	}
	_ = service.SaveTariff(ctx, owner, budget.Tariff{From: "AE", To: "KG", Lines: freight})

	got, err := service.Budget(ctx, logist, id)

	if err != nil || !got.Saved || len(got.Plan.Lines) != 0 {
		t.Fatalf("%+v %v", got, err)
	}
}

func TestWhoMaySeeAndChange(t *testing.T) {
	ctx := context.Background()
	service, id := setup(t)
	if _, err := service.Budget(ctx, driver, id); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("driver: %v", err)
	}
	if _, err := service.Save(ctx, alien, id, budget.Plan{}); !errors.Is(err, order.ErrNotFound) {
		t.Errorf("another company: %v", err)
	}
	if err := service.SaveTariff(ctx, logist, budget.Tariff{From: "AE", To: "KG"}); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("logist tariff: %v", err)
	}
	if err := service.SaveRates(ctx, logist, budget.DefaultRates()); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("logist rates: %v", err)
	}
}

func TestSeveralVariantsStartTheBudgetFromTheCheapest(t *testing.T) {
	ctx := context.Background()
	service, id := setup(t)
	dear := []budget.Line{{Kind: budget.Freight, Title: "Дорого", Amount: order.Money{AmountMinor: 200_000, Currency: "USD"}}}
	_ = service.SaveTariff(ctx, owner, budget.Tariff{From: "AE", To: "KG", Name: "А", Lines: dear})
	_ = service.SaveTariff(ctx, owner, budget.Tariff{From: "AE", To: "KG", Name: "Б", Lines: freight})

	got, err := service.Budget(ctx, logist, id)

	if err != nil || len(got.Options) != 2 || got.Options[0].Name != "Б" || got.Plan.Lines[0].Title != "Автовоз" {
		t.Fatalf("%+v %v", got, err)
	}
	planned, err := service.Compare(ctx, logist, budget.Route{From: "AE", To: "KG"}, order.Money{Currency: "USD"})
	if err != nil || len(planned) != 2 {
		t.Fatalf("%+v %v", planned, err)
	}
	if _, err := service.Compare(ctx, driver, budget.Route{From: "AE", To: "KG"}, order.Money{Currency: "USD"}); !errors.Is(err, access.ErrForbidden) {
		t.Errorf("driver: %v", err)
	}
	if theirs, _ := service.Compare(ctx, alien, budget.Route{From: "AE", To: "KG"}, order.Money{Currency: "USD"}); len(theirs) != 0 {
		t.Errorf("another company: %+v", theirs)
	}
}
