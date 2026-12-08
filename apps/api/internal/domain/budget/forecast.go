package budget

import (
	"errors"
	"math"
	"regexp"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/carsblock/api/internal/domain/order"
)

type Money = order.Money

type Kind string

const (
	Freight Kind = "freight"
	Border  Kind = "border"
	Transit Kind = "transit"
	Customs Kind = "customs"
	Other   Kind = "other"
)

var kinds = []Kind{Freight, Border, Transit, Customs, Other}

// Mode is how a car is moved along a leg of the route.
type Mode string

const (
	Truck Mode = "truck"
	Ferry Mode = "ferry"
	Sea   Mode = "sea"
	Rail  Mode = "rail"
	Drive Mode = "drive" // under its own power
)

var modes = []Mode{Truck, Ferry, Sea, Rail, Drive}

// Line is one expected expense. With a mode it is also a leg of the route.
type Line struct {
	Kind   Kind
	Title  string
	Amount Money
	// ByClient is paid by the client on top of the price and does not reduce the margin.
	ByClient bool
	Mode     Mode
	Country  string // ISO 3166-1 alpha-2 of the leg, may be empty
	Days     int
}

// Plan is what a person has entered for one order.
type Plan struct {
	Vehicle Vehicle
	Lines   []Line
	// DutyOverride replaces the calculated duty.
	DutyOverride *Money
	// DutyByUs includes the duty in our costs; normally the client pays it.
	DutyByUs bool
}

// Tariff is one usual way to get from one country to another. A company may keep
// several for the same pair; the name tells them apart.
type Tariff struct {
	From, To string // ISO 3166-1 alpha-2
	Name     string
	Lines    []Line
}

// Currencies a budget understands.
var Currencies = []string{"KGS", "USD", "EUR", "KZT", "RUB", "AED"}

// Rates is the price of one unit of each currency in som.
type Rates map[string]float64

// DefaultRates are the official rates of the National Bank of the Kyrgyz Republic
// for 05.12.2026 (AED through its dollar peg). A company replaces them with its own.
func DefaultRates() Rates {
	return Rates{"KGS": 1, "USD": 87.45, "EUR": 94.4679, "KZT": 0.1912, "RUB": 1.0549, "AED": 23.81}
}

// Convert reports false when a rate is missing.
func (r Rates) Convert(m Money, to string) (Money, bool) {
	from, target := r[m.Currency], r[to]
	if from <= 0 || target <= 0 {
		return Money{}, false
	}
	return Money{AmountMinor: int64(math.Round(float64(m.AmountMinor) * from / target)), Currency: to}, true
}

// Customs union: a car already inside it crosses borders without duty.
var union = []string{"AM", "BY", "KG", "KZ", "RU"}

func InUnion(country string) bool { return slices.Contains(union, country) }

// Route is known by country; a city typed by hand has none.
type Route struct{ From, To string }

type DutyStatus string

const (
	DutyCalculated  DutyStatus = "calculated"
	DutyManual      DutyStatus = "manual"
	DutyNotNeeded   DutyStatus = "not_needed"
	DutyUnavailable DutyStatus = "unavailable"
)

type DutyState struct {
	Status DutyStatus
	Amount Money
	Rule   *Duty // only when calculated
}

// Warning codes. Clients translate them.
type Warning string

const (
	UnknownRoute    Warning = "unknown_route"
	OutsideUnion    Warning = "outside_union"
	NeedVehicle     Warning = "need_vehicle"
	ElectricManual  Warning = "electric_manual"
	FeesNotIncluded Warning = "fees_not_included"
)

// Forecast is in the currency of the order price.
type Forecast struct {
	Price       Money
	Costs       Money // ours
	ClientExtra Money // paid by the client on top of the price
	Margin      Money // may be negative
	Duty        DutyState
	Warnings    []Warning
}

func Estimate(plan Plan, price Money, route Route, rates Rates, on time.Time) Forecast {
	result := Forecast{Price: price, Warnings: []Warning{}}
	result.Duty = duty(plan, route, rates, on, &result.Warnings)

	ours, theirs := int64(0), int64(0)
	add := func(amount Money, byClient bool) {
		converted, ok := rates.Convert(amount, price.Currency)
		if !ok {
			return
		}
		if byClient {
			theirs += converted.AmountMinor
		} else {
			ours += converted.AmountMinor
		}
	}
	for _, line := range plan.Lines {
		add(line.Amount, line.ByClient)
	}
	if result.Duty.Status == DutyCalculated || result.Duty.Status == DutyManual {
		add(result.Duty.Amount, !plan.DutyByUs)
	}
	result.Costs = Money{AmountMinor: ours, Currency: price.Currency}
	result.ClientExtra = Money{AmountMinor: theirs, Currency: price.Currency}
	result.Margin = Money{AmountMinor: price.AmountMinor - ours, Currency: price.Currency}
	return result
}

func duty(plan Plan, route Route, rates Rates, on time.Time, warnings *[]Warning) DutyState {
	warn := func(w Warning) { *warnings = append(*warnings, w) }
	imported := route.From != "" && !InUnion(route.From) && InUnion(route.To)
	if imported {
		// Recycling and registration fees differ by country and are entered as lines.
		warn(FeesNotIncluded)
	}
	if plan.DutyOverride != nil {
		return DutyState{Status: DutyManual, Amount: *plan.DutyOverride}
	}
	unavailable := DutyState{Status: DutyUnavailable}
	switch {
	case route.From == "" || route.To == "":
		warn(UnknownRoute)
		return unavailable
	case InUnion(route.From) && InUnion(route.To):
		return DutyState{Status: DutyNotNeeded}
	case !InUnion(route.To):
		warn(OutsideUnion)
		return unavailable
	}
	value, _ := rates.Convert(plan.Vehicle.Value, "EUR")
	calculated, err := CalculateDuty(plan.Vehicle, value.AmountMinor, on)
	if errors.Is(err, ErrElectric) {
		warn(ElectricManual)
		return unavailable
	}
	if err != nil {
		warn(NeedVehicle)
		return unavailable
	}
	return DutyState{Status: DutyCalculated, Amount: Money{AmountMinor: calculated.EURMinor, Currency: "EUR"}, Rule: &calculated}
}

const (
	maxLines  = 30
	maxTitle  = 120
	maxName   = 80
	maxDays   = 365
	maxAmount = 1_000_000_000_000 // 10 billion in major units
)

func validMoney(m Money) bool {
	return m.AmountMinor >= 0 && m.AmountMinor <= maxAmount && slices.Contains(Currencies, m.Currency)
}

func validLines(lines []Line) ([]Line, bool) {
	if len(lines) > maxLines {
		return nil, false
	}
	result := []Line{}
	for _, line := range lines {
		line.Title = strings.TrimSpace(line.Title)
		if line.Title == "" || utf8.RuneCountInString(line.Title) > maxTitle || !slices.Contains(kinds, line.Kind) ||
			!validMoney(line.Amount) || (line.Mode != "" && !slices.Contains(modes, line.Mode)) ||
			(line.Country != "" && !countryCode(line.Country)) || line.Days < 0 || line.Days > maxDays {
			return nil, false
		}
		result = append(result, line)
	}
	return result, true
}

// Validated returns the plan with trimmed titles or says which part is wrong.
func (p Plan) Validated() (Plan, error) {
	fields := map[string]string{}
	lines, ok := validLines(p.Lines)
	if !ok {
		fields["lines"] = order.Invalid
	}
	v := p.Vehicle
	badValue := v.Value != (Money{}) && !validMoney(v.Value)
	if badValue || v.EngineCC < 0 || v.EngineCC > 20_000 || (v.Year != 0 && (v.Year < 1950 || v.Year > 2100)) ||
		v.Month < 0 || v.Month > 12 {
		fields["vehicle"] = order.Invalid
	}
	if p.DutyOverride != nil && !validMoney(*p.DutyOverride) {
		fields["duty"] = order.Invalid
	}
	if len(fields) > 0 {
		return Plan{}, &order.ValidationError{Fields: fields}
	}
	p.Lines = lines
	return p, nil
}

var countryCode = regexp.MustCompile(`^[A-Z]{2}$`).MatchString

// Validated allows no lines: saving an empty tariff removes it.
func (t Tariff) Validated() (Tariff, error) {
	fields := map[string]string{}
	if !countryCode(t.From) || !countryCode(t.To) {
		fields["countries"] = order.Invalid
	}
	t.Name = strings.TrimSpace(t.Name)
	if utf8.RuneCountInString(t.Name) > maxName {
		fields["name"] = order.Invalid
	}
	lines, ok := validLines(t.Lines)
	if !ok {
		fields["lines"] = order.Invalid
	}
	if len(fields) > 0 {
		return Tariff{}, &order.ValidationError{Fields: fields}
	}
	t.Lines = lines
	return t, nil
}

// Validated requires a positive rate for every currency; som is the unit.
func (r Rates) Validated() (Rates, error) {
	result := Rates{}
	for _, currency := range Currencies {
		rate := r[currency]
		if currency == "KGS" {
			rate = 1
		}
		if !(rate > 0 && rate < 1_000_000) {
			return nil, &order.ValidationError{Fields: map[string]string{"rates": order.Invalid}}
		}
		result[currency] = rate
	}
	return result, nil
}
