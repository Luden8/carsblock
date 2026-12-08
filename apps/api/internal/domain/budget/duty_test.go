package budget_test

import (
	"errors"
	"testing"
	"time"

	"github.com/carsblock/api/internal/domain/budget"
)

var today = time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

// Единые ставки для физлиц: Решение Совета ЕЭК № 107, приложение 2, таблица 2.
// Редакция с 18.04.2026, https://www.alta.ru/tamdoc/17sr0107/
func TestDutyFollowsTheDecisionTable(t *testing.T) {
	cases := []struct {
		name        string
		valueEUR    int64
		cc          int
		year, month int
		wantEUR     int64
	}{
		{"older than 5 years, by volume", 18_000, 2500, 2018, 0, 12_500},
		{"older than 5 years, smallest engine", 0, 1000, 2015, 0, 3_000},
		{"older than 5 years, above 3 litres", 0, 3500, 2015, 0, 19_950},
		{"3 to 5 years", 0, 2000, 2022, 6, 5_400},
		{"3 to 5 years, 1.5 litres", 0, 1500, 2022, 6, 2_550},
		{"new, cheap: percent wins", 8_000, 1000, 2025, 0, 4_320},
		{"new, cheap: minimum per cm3 wins", 3_000, 2000, 2025, 0, 5_000},
		{"new, second bracket", 16_000, 1500, 2025, 0, 7_680},
		{"new, third bracket", 40_000, 3000, 2025, 0, 19_200},
		{"new, fourth bracket: minimum wins", 50_000, 4000, 2025, 0, 30_000},
		{"new, fifth bracket", 100_000, 3000, 2025, 0, 48_000},
		{"new, top bracket: minimum wins", 170_000, 6000, 2025, 0, 120_000},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			got, err := budget.CalculateDuty(budget.Vehicle{EngineCC: c.cc, Year: c.year, Month: c.month}, c.valueEUR*100, today)
			if err != nil || got.EURMinor != c.wantEUR*100 {
				t.Errorf("got %d (%v), want %d EUR", got.EURMinor/100, err, c.wantEUR)
			}
		})
	}
}

// Решение Коллегии ЕЭК № 74: известен только год — выпуск 1 июля, год и месяц — 15-е число.
func TestAgeCountsFromTheMomentOfRelease(t *testing.T) {
	age := func(year, month int) budget.Age {
		duty, err := budget.CalculateDuty(budget.Vehicle{EngineCC: 2000, Year: year, Month: month}, 1_000_000, today)
		if err != nil {
			t.Fatal(err)
		}
		return duty.Age
	}
	for _, c := range []struct {
		year, month int
		want        budget.Age
	}{
		{2023, 12, budget.UpToThree}, // 15.12.2023: три года ещё не прошли
		{2023, 11, budget.ThreeToFive},
		{2023, 0, budget.ThreeToFive}, // 01.07.2023
		{2021, 12, budget.ThreeToFive},
		{2021, 0, budget.OverFive},
	} {
		if got := age(c.year, c.month); got != c.want {
			t.Errorf("%d-%02d: got %s, want %s", c.year, c.month, got, c.want)
		}
	}
}

func TestDutyNeedsTheVehicle(t *testing.T) {
	for name, v := range map[string]budget.Vehicle{
		"no volume":               {Year: 2018},
		"no year":                 {EngineCC: 2000},
		"new car without a value": {EngineCC: 2000, Year: 2025},
	} {
		if _, err := budget.CalculateDuty(v, 0, today); !errors.Is(err, budget.ErrNeedVehicle) {
			t.Errorf("%s: %v", name, err)
		}
	}
	// Электромобили платят совокупный платёж по другим правилам: не считаем.
	if _, err := budget.CalculateDuty(budget.Vehicle{Electric: true, Year: 2025}, 100, today); !errors.Is(err, budget.ErrElectric) {
		t.Error(err)
	}
}
