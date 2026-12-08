package budget_test

import (
	"testing"

	"github.com/carsblock/api/internal/domain/budget"
)

func leg(title string, mode budget.Mode, days int, amount int64, currency string) budget.Line {
	return budget.Line{Kind: budget.Freight, Title: title, Mode: mode, Days: days,
		Amount: budget.Money{AmountMinor: amount, Currency: currency}}
}

func TestCompareOrdersVariantsByOurCostsAndMarksTheBest(t *testing.T) {
	broker := leg("Брокер", "", 0, 100_000, "USD")
	broker.ByClient = true
	variants := []budget.Tariff{
		{Name: "Быстрый", Lines: []budget.Line{leg("a", budget.Truck, 5, 150_000, "USD"), leg("b", budget.Truck, 6, 30_000, "USD")}},
		{Name: "Дешёвый", Lines: []budget.Line{leg("c", budget.Ferry, 15, 120_000, "USD"), broker}},
		{Name: "Дорогой", Lines: []budget.Line{leg("d", budget.Sea, 30, 200_000, "EUR")}},
	}
	rates := budget.Rates{"USD": 90, "EUR": 99}

	got := budget.Compare(variants, budget.Money{AmountMinor: 185_000, Currency: "USD"}, rates)

	if got[0].Name != "Дешёвый" || got[1].Name != "Быстрый" || got[2].Name != "Дорогой" {
		t.Fatalf("order: %+v", got)
	}
	cheap, fast, dear := got[0], got[1], got[2]
	if cheap.Costs.AmountMinor != 120_000 || cheap.ClientExtra.AmountMinor != 100_000 || cheap.Margin.AmountMinor != 65_000 {
		t.Errorf("cheap: %+v", cheap)
	}
	if !cheap.Cheapest || cheap.Fastest || !fast.Fastest || fast.Cheapest || fast.Days != 11 {
		t.Errorf("marks: %+v %+v", cheap, fast)
	}
	if dear.Costs.AmountMinor != 220_000 || dear.Margin.AmountMinor != -35_000 {
		t.Errorf("converted: %+v", dear)
	}
}

func TestCompareMarksNothingWhenThereIsNoChoice(t *testing.T) {
	got := budget.Compare([]budget.Tariff{{Lines: []budget.Line{leg("a", budget.Truck, 3, 1, "USD")}}},
		budget.Money{Currency: "USD"}, budget.Rates{"USD": 90})

	if len(got) != 1 || got[0].Cheapest || got[0].Fastest {
		t.Errorf("%+v", got)
	}
}

func TestVariantWithoutDaysIsNeverTheFastest(t *testing.T) {
	got := budget.Compare([]budget.Tariff{
		{Name: "без срока", Lines: []budget.Line{leg("a", "", 0, 1, "USD")}},
		{Name: "со сроком", Lines: []budget.Line{leg("b", budget.Truck, 9, 2, "USD")}},
	}, budget.Money{Currency: "USD"}, budget.Rates{"USD": 90})

	if got[0].Fastest || !got[1].Fastest {
		t.Errorf("%+v", got)
	}
}

func TestLegFieldsAreValidated(t *testing.T) {
	good := budget.Line{Kind: budget.Freight, Title: "t", Mode: budget.Rail, Country: "KZ", Days: 3,
		Amount: budget.Money{AmountMinor: 1, Currency: "USD"}}
	for name, change := range map[string]func(*budget.Line){
		"mode":     func(l *budget.Line) { l.Mode = "teleport" },
		"country":  func(l *budget.Line) { l.Country = "Казахстан" },
		"days":     func(l *budget.Line) { l.Days = -1 },
		"too long": func(l *budget.Line) { l.Days = 400 },
	} {
		line := good
		change(&line)
		if _, err := (budget.Plan{Lines: []budget.Line{line}}).Validated(); err == nil {
			t.Errorf("%s accepted", name)
		}
	}
	if _, err := (budget.Plan{Lines: []budget.Line{good}}).Validated(); err != nil {
		t.Error(err)
	}
}
