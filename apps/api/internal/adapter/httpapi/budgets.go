package httpapi

import (
	"net/http"

	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
)

type budgetLine struct {
	Kind     budget.Kind `json:"kind"`
	Title    string      `json:"title"`
	Amount   money       `json:"amount"`
	ByClient bool        `json:"byClient"`
}

type budgetVehicle struct {
	Value    *money `json:"value,omitempty"`
	EngineCC int    `json:"engineCc,omitempty"`
	Year     int    `json:"year,omitempty"`
	Month    int    `json:"month,omitempty"`
	Electric bool   `json:"electric,omitempty"`
}

type budgetPlan struct {
	Vehicle      budgetVehicle `json:"vehicle"`
	Lines        []budgetLine  `json:"lines"`
	DutyOverride *money        `json:"dutyOverride,omitempty"`
	DutyByUs     bool          `json:"dutyByUs"`
}

type dutyRule struct {
	Age        budget.Age `json:"age"`
	Percent    int        `json:"percent,omitempty"`
	CentsPerCC int64      `json:"centsPerCc"`
}

type dutyView struct {
	Status budget.DutyStatus `json:"status"`
	Amount *money            `json:"amount,omitempty"`
	Rule   *dutyRule         `json:"rule,omitempty"`
}

type forecastView struct {
	Price       money            `json:"price"`
	Costs       money            `json:"costs"`
	ClientExtra money            `json:"clientExtra"`
	Margin      money            `json:"margin"`
	Duty        dutyView         `json:"duty"`
	Warnings    []budget.Warning `json:"warnings"`
}

type budgetView struct {
	budgetPlan
	Saved bool `json:"saved"`
	Route struct {
		From string `json:"from,omitempty"`
		To   string `json:"to,omitempty"`
	} `json:"route"`
	Forecast forecastView `json:"forecast"`
}

type tariffBody struct {
	From  string       `json:"from"`
	To    string       `json:"to"`
	Lines []budgetLine `json:"lines"`
}

func toMoney(m budget.Money) money { return money{AmountMinor: m.AmountMinor, Currency: m.Currency} }
func (m money) domain() budget.Money {
	return budget.Money{AmountMinor: m.AmountMinor, Currency: m.Currency}
}

func toLines(lines []budget.Line) []budgetLine {
	result := []budgetLine{}
	for _, l := range lines {
		result = append(result, budgetLine{Kind: l.Kind, Title: l.Title, Amount: toMoney(l.Amount), ByClient: l.ByClient})
	}
	return result
}

func domainLines(lines []budgetLine) []budget.Line {
	result := []budget.Line{}
	for _, l := range lines {
		result = append(result, budget.Line{Kind: l.Kind, Title: l.Title, Amount: l.Amount.domain(), ByClient: l.ByClient})
	}
	return result
}

func (p budgetPlan) domain() budget.Plan {
	v := p.Vehicle
	plan := budget.Plan{
		Vehicle: budget.Vehicle{EngineCC: v.EngineCC, Year: v.Year, Month: v.Month, Electric: v.Electric},
		Lines:   domainLines(p.Lines), DutyByUs: p.DutyByUs,
	}
	if v.Value != nil {
		plan.Vehicle.Value = v.Value.domain()
	}
	if p.DutyOverride != nil {
		override := p.DutyOverride.domain()
		plan.DutyOverride = &override
	}
	return plan
}

func toBudgetView(view budgets.View) budgetView {
	plan, f := view.Plan, view.Forecast
	v := plan.Vehicle
	result := budgetView{
		budgetPlan: budgetPlan{
			Vehicle: budgetVehicle{EngineCC: v.EngineCC, Year: v.Year, Month: v.Month, Electric: v.Electric},
			Lines:   toLines(plan.Lines), DutyByUs: plan.DutyByUs,
		},
		Saved: view.Saved,
		Forecast: forecastView{
			Price: toMoney(f.Price), Costs: toMoney(f.Costs), ClientExtra: toMoney(f.ClientExtra), Margin: toMoney(f.Margin),
			Duty: dutyView{Status: f.Duty.Status}, Warnings: f.Warnings,
		},
	}
	result.Route.From, result.Route.To = view.Route.From, view.Route.To
	if v.Value != (budget.Money{}) {
		value := toMoney(v.Value)
		result.Vehicle.Value = &value
	}
	if plan.DutyOverride != nil {
		override := toMoney(*plan.DutyOverride)
		result.DutyOverride = &override
	}
	if f.Duty.Status == budget.DutyCalculated || f.Duty.Status == budget.DutyManual {
		amount := toMoney(f.Duty.Amount)
		result.Forecast.Duty.Amount = &amount
	}
	if rule := f.Duty.Rule; rule != nil {
		result.Forecast.Duty.Rule = &dutyRule{Age: rule.Age, Percent: rule.Percent, CentsPerCC: rule.CentsPerCC}
	}
	return result
}

func (h *handler) budget(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	view, err := h.Budgets.Budget(r.Context(), me.Actor, r.PathValue("id"))
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, toBudgetView(view))
}

func (h *handler) saveBudget(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body budgetPlan
	if !decode(w, r, &body) {
		return
	}
	view, err := h.Budgets.Save(r.Context(), me.Actor, r.PathValue("id"), body.domain())
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, http.StatusOK, toBudgetView(view))
}

func (h *handler) tariffs(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	settings, err := h.Budgets.Settings(r.Context(), me.Actor)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := []tariffBody{}
	for _, t := range settings.Tariffs {
		items = append(items, tariffBody{From: t.From, To: t.To, Lines: toLines(t.Lines)})
	}
	reply(w, http.StatusOK, map[string]any{"items": items, "rates": settings.Rates, "defaultRates": settings.DefaultRates})
}

func (h *handler) saveTariff(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body tariffBody
	if !decode(w, r, &body) {
		return
	}
	tariff := budget.Tariff{From: body.From, To: body.To, Lines: domainLines(body.Lines)}
	if err := h.Budgets.SaveTariff(r.Context(), me.Actor, tariff); err != nil {
		h.fail(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *handler) saveRates(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Rates budget.Rates `json:"rates"`
	}
	if !decode(w, r, &body) {
		return
	}
	if err := h.Budgets.SaveRates(r.Context(), me.Actor, body.Rates); err != nil {
		h.fail(w, r, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
