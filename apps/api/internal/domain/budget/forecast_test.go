package budget_test

import (
	"errors"
	"slices"
	"testing"

	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/domain/order"
)

var rates = budget.Rates{"KGS": 1, "USD": 80, "EUR": 100, "KZT": 0.2, "RUB": 1, "AED": 20}

func money(amount int64, currency string) order.Money {
	return order.Money{AmountMinor: amount * 100, Currency: currency}
}

func importPlan() budget.Plan {
	return budget.Plan{
		Vehicle: budget.Vehicle{Value: money(20_000, "USD"), EngineCC: 2500, Year: 2018},
		Lines: []budget.Line{
			{Kind: budget.Freight, Title: "Автовоз", Amount: money(1_500, "USD")},
			{Kind: budget.Border, Title: "Граница", Amount: money(8_000, "KGS")},
			{Kind: budget.Customs, Title: "Брокер", Amount: money(200, "USD"), ByClient: true},
		},
	}
}

func TestForecastKeepsClientPaymentsOutOfTheMargin(t *testing.T) {
	got := budget.Estimate(importPlan(), money(3_000, "USD"), budget.Route{From: "AE", To: "KG"}, rates, today)

	// Наши: 1500 USD + 8000 KGS (100 USD). Клиента: 200 USD + пошлина 12 500 EUR = 15 625 USD.
	if got.Costs != money(1_600, "USD") || got.Margin != money(1_400, "USD") || got.ClientExtra != money(15_825, "USD") {
		t.Errorf("costs %v, margin %v, client %v", got.Costs, got.Margin, got.ClientExtra)
	}
	if got.Duty.Status != budget.DutyCalculated || got.Duty.Amount != money(12_500, "EUR") {
		t.Errorf("duty %+v", got.Duty)
	}
	if !slices.Contains(got.Warnings, budget.FeesNotIncluded) {
		t.Errorf("warnings %v", got.Warnings)
	}
}

func TestDutyCanBeOursAndCanBeCorrected(t *testing.T) {
	plan := importPlan()
	override := money(1_000, "USD")
	plan.DutyOverride, plan.DutyByUs = &override, true
	got := budget.Estimate(plan, money(3_000, "USD"), budget.Route{From: "AE", To: "KG"}, rates, today)
	if got.Duty.Status != budget.DutyManual || got.Duty.Amount != override || got.Margin != money(400, "USD") {
		t.Errorf("%+v margin %v", got.Duty, got.Margin)
	}
}

func TestWhenDutyIsNotCalculated(t *testing.T) {
	cases := []struct {
		name    string
		route   budget.Route
		status  budget.DutyStatus
		warning budget.Warning
	}{
		{"inside the union nothing is due", budget.Route{From: "KZ", To: "KG"}, budget.DutyNotNeeded, ""},
		{"outside the union we do not know the rules", budget.Route{From: "AE", To: "UZ"}, budget.DutyUnavailable, budget.OutsideUnion},
		{"a city typed by hand has no country", budget.Route{To: "KG"}, budget.DutyUnavailable, budget.UnknownRoute},
	}
	for _, c := range cases {
		got := budget.Estimate(importPlan(), money(3_000, "USD"), c.route, rates, today)
		if got.Duty.Status != c.status || (c.warning != "" && !slices.Contains(got.Warnings, c.warning)) {
			t.Errorf("%s: %+v %v", c.name, got.Duty, got.Warnings)
		}
	}
}

func TestPlanIsValidated(t *testing.T) {
	negative := money(-1, "USD")
	for field, plan := range map[string]budget.Plan{
		"lines":   {Lines: []budget.Line{{Kind: budget.Freight, Title: " ", Amount: money(1, "USD")}}},
		"vehicle": {Vehicle: budget.Vehicle{Year: 1800}},
		"duty":    {DutyOverride: &negative},
	} {
		_, err := plan.Validated()
		var invalid *order.ValidationError
		if !errors.As(err, &invalid) || invalid.Fields[field] == "" {
			t.Errorf("%s: %v", field, err)
		}
	}
}
