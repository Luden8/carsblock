package repotest

import (
	"context"
	"reflect"
	"testing"

	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/google/uuid"
)

// RunBudgets holds the behaviour every budgets.Repository must satisfy.
func RunBudgets(t *testing.T, newRepo func(t *testing.T) budgets.Repository) {
	ctx := context.Background()
	usd := func(amount int64) order.Money { return order.Money{AmountMinor: amount, Currency: "USD"} }
	override := usd(500)
	plan := budget.Plan{
		Vehicle: budget.Vehicle{Value: usd(2_000_000), EngineCC: 2500, Year: 2018, Month: 3, Electric: true},
		Lines: []budget.Line{{
			Kind: budget.Border, Title: "Граница", Amount: usd(100), ByClient: true,
			Mode: budget.Rail, Country: "KZ", Days: 3,
		}},
		DutyOverride: &override,
		DutyByUs:     true,
	}

	t.Run("keeps a plan inside its company", func(t *testing.T) {
		repo := newRepo(t)
		tenant, other, orderID := uuid.NewString(), uuid.NewString(), uuid.NewString()
		if _, ok, err := repo.Plan(ctx, tenant, orderID); ok || err != nil {
			t.Fatalf("a new order has no plan: %v %v", ok, err)
		}
		if err := repo.SavePlan(ctx, tenant, orderID, plan); err != nil {
			t.Fatal(err)
		}
		got, ok, err := repo.Plan(ctx, tenant, orderID)
		if err != nil || !ok || !reflect.DeepEqual(got, plan) {
			t.Fatalf("%+v %v %v", got, ok, err)
		}
		if _, ok, _ := repo.Plan(ctx, other, orderID); ok {
			t.Error("another company reads the plan")
		}
		if err := repo.SavePlan(ctx, other, orderID, budget.Plan{Lines: []budget.Line{}}); err != nil {
			t.Fatal(err)
		}
		if got, _, _ := repo.Plan(ctx, tenant, orderID); len(got.Lines) != 1 {
			t.Error("another company overwrote the plan")
		}
	})

	t.Run("replaces, orders and deletes tariffs of one company", func(t *testing.T) {
		repo := newRepo(t)
		tenant, other := uuid.NewString(), uuid.NewString()
		line := []budget.Line{{Kind: budget.Freight, Title: "Автовоз", Amount: usd(1)}}
		for _, tariff := range []budget.Tariff{{From: "GE", To: "KZ", Lines: line}, {From: "AE", To: "KG", Lines: line}} {
			if err := repo.SaveTariff(ctx, tenant, tariff); err != nil {
				t.Fatal(err)
			}
		}
		line = []budget.Line{{Kind: budget.Freight, Title: "Паром", Amount: usd(2)}}
		if err := repo.SaveTariff(ctx, tenant, budget.Tariff{From: "AE", To: "KG", Lines: line}); err != nil {
			t.Fatal(err)
		}
		got, err := repo.Tariffs(ctx, tenant)
		if err != nil || len(got) != 2 || got[0].From != "AE" || got[0].Lines[0].Title != "Паром" || got[1].From != "GE" {
			t.Fatalf("%+v %v", got, err)
		}
		if foreign, _ := repo.Tariffs(ctx, other); len(foreign) != 0 {
			t.Error("another company reads tariffs")
		}
		if err := repo.DeleteTariff(ctx, other, "AE", "KG", ""); err != nil {
			t.Fatal(err)
		}
		if got, _ := repo.Tariffs(ctx, tenant); len(got) != 2 {
			t.Error("another company deleted a tariff")
		}
		if err := repo.DeleteTariff(ctx, tenant, "AE", "KG", ""); err != nil {
			t.Fatal(err)
		}
		if got, _ := repo.Tariffs(ctx, tenant); len(got) != 1 {
			t.Errorf("%+v", got)
		}
	})

	t.Run("keeps several named variants of one direction", func(t *testing.T) {
		repo := newRepo(t)
		tenant := uuid.NewString()
		line := []budget.Line{{Kind: budget.Freight, Title: "x", Amount: usd(1), Mode: budget.Sea, Country: "CN", Days: 20}}
		for _, name := range []string{"Морем", "Каспий"} {
			if err := repo.SaveTariff(ctx, tenant, budget.Tariff{From: "AE", To: "KG", Name: name, Lines: line}); err != nil {
				t.Fatal(err)
			}
		}
		got, err := repo.Tariffs(ctx, tenant)
		if err != nil || len(got) != 2 || got[0].Name != "Каспий" || got[1].Name != "Морем" || got[0].Lines[0] != line[0] {
			t.Fatalf("%+v %v", got, err)
		}
		if err := repo.DeleteTariff(ctx, tenant, "AE", "KG", "Морем"); err != nil {
			t.Fatal(err)
		}
		if got, _ := repo.Tariffs(ctx, tenant); len(got) != 1 || got[0].Name != "Каспий" {
			t.Errorf("%+v", got)
		}
	})

	t.Run("keeps exchange rates per company", func(t *testing.T) {
		repo := newRepo(t)
		tenant := uuid.NewString()
		if _, own, err := repo.Rates(ctx, tenant); own || err != nil {
			t.Fatalf("%v %v", own, err)
		}
		for _, usdRate := range []float64{80, 90.5} {
			if err := repo.SaveRates(ctx, tenant, budget.Rates{"USD": usdRate}); err != nil {
				t.Fatal(err)
			}
		}
		got, own, err := repo.Rates(ctx, tenant)
		if err != nil || !own || got["USD"] != 90.5 {
			t.Fatalf("%v %v %v", got, own, err)
		}
		if _, own, _ := repo.Rates(ctx, uuid.NewString()); own {
			t.Error("another company reads rates")
		}
	})
}
