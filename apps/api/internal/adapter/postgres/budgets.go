package postgres

import (
	"context"
	"errors"

	"github.com/carsblock/api/internal/domain/budget"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Budgets struct{ pool *pgxpool.Pool }

func NewBudgets(pool *pgxpool.Pool) *Budgets { return &Budgets{pool: pool} }

// The stored form has its own names, so renaming a domain field does not lose data.
type moneyRow struct {
	Amount   int64  `json:"amount"`
	Currency string `json:"currency"`
}

type lineRow struct {
	Kind     budget.Kind `json:"kind"`
	Title    string      `json:"title"`
	Amount   moneyRow    `json:"amount"`
	ByClient bool        `json:"byClient"`
	Mode     budget.Mode `json:"mode,omitempty"`
	Country  string      `json:"country,omitempty"`
	Days     int         `json:"days,omitempty"`
}

type planRow struct {
	Value        moneyRow  `json:"value"`
	EngineCC     int       `json:"engineCc"`
	Year         int       `json:"year"`
	Month        int       `json:"month"`
	Electric     bool      `json:"electric"`
	Lines        []lineRow `json:"lines"`
	DutyOverride *moneyRow `json:"dutyOverride"`
	DutyByUs     bool      `json:"dutyByUs"`
}

func toMoneyRow(m budget.Money) moneyRow {
	return moneyRow{Amount: m.AmountMinor, Currency: m.Currency}
}
func (m moneyRow) money() budget.Money {
	return budget.Money{AmountMinor: m.Amount, Currency: m.Currency}
}

func toLineRows(lines []budget.Line) []lineRow {
	rows := []lineRow{}
	for _, l := range lines {
		rows = append(rows, lineRow{
			Kind: l.Kind, Title: l.Title, Amount: toMoneyRow(l.Amount), ByClient: l.ByClient,
			Mode: l.Mode, Country: l.Country, Days: l.Days,
		})
	}
	return rows
}

func toLines(rows []lineRow) []budget.Line {
	lines := []budget.Line{}
	for _, r := range rows {
		lines = append(lines, budget.Line{
			Kind: r.Kind, Title: r.Title, Amount: r.Amount.money(), ByClient: r.ByClient,
			Mode: r.Mode, Country: r.Country, Days: r.Days,
		})
	}
	return lines
}

func (b *Budgets) Plan(ctx context.Context, tenantID, orderID string) (budget.Plan, bool, error) {
	var row planRow
	err := b.pool.QueryRow(ctx, `SELECT plan FROM budgets WHERE tenant_id = $1 AND order_id = $2`, tenantID, orderID).Scan(&row)
	if errors.Is(err, pgx.ErrNoRows) {
		return budget.Plan{}, false, nil
	}
	if err != nil {
		return budget.Plan{}, false, err
	}
	plan := budget.Plan{
		Vehicle: budget.Vehicle{Value: row.Value.money(), EngineCC: row.EngineCC, Year: row.Year, Month: row.Month, Electric: row.Electric},
		Lines:   toLines(row.Lines), DutyByUs: row.DutyByUs,
	}
	if row.DutyOverride != nil {
		override := row.DutyOverride.money()
		plan.DutyOverride = &override
	}
	return plan, true, nil
}

func (b *Budgets) SavePlan(ctx context.Context, tenantID, orderID string, plan budget.Plan) error {
	v := plan.Vehicle
	row := planRow{
		Value: toMoneyRow(v.Value), EngineCC: v.EngineCC, Year: v.Year, Month: v.Month, Electric: v.Electric,
		Lines: toLineRows(plan.Lines), DutyByUs: plan.DutyByUs,
	}
	if plan.DutyOverride != nil {
		override := toMoneyRow(*plan.DutyOverride)
		row.DutyOverride = &override
	}
	_, err := b.pool.Exec(ctx, `INSERT INTO budgets (tenant_id, order_id, plan) VALUES ($1, $2, $3)
		ON CONFLICT (tenant_id, order_id) DO UPDATE SET plan = excluded.plan`, tenantID, orderID, row)
	return err
}

func (b *Budgets) Tariffs(ctx context.Context, tenantID string) ([]budget.Tariff, error) {
	rows, err := b.pool.Query(ctx, `SELECT from_country, to_country, name, lines FROM tariffs
		WHERE tenant_id = $1 ORDER BY from_country, to_country, name`, tenantID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := []budget.Tariff{}
	for rows.Next() {
		var tariff budget.Tariff
		var lines []lineRow
		if err := rows.Scan(&tariff.From, &tariff.To, &tariff.Name, &lines); err != nil {
			return nil, err
		}
		tariff.Lines = toLines(lines)
		result = append(result, tariff)
	}
	return result, rows.Err()
}

func (b *Budgets) SaveTariff(ctx context.Context, tenantID string, tariff budget.Tariff) error {
	_, err := b.pool.Exec(ctx, `INSERT INTO tariffs (tenant_id, from_country, to_country, name, lines) VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT (tenant_id, from_country, to_country, name) DO UPDATE SET lines = excluded.lines`,
		tenantID, tariff.From, tariff.To, tariff.Name, toLineRows(tariff.Lines))
	return err
}

func (b *Budgets) DeleteTariff(ctx context.Context, tenantID, from, to, name string) error {
	_, err := b.pool.Exec(ctx, `DELETE FROM tariffs WHERE tenant_id = $1 AND from_country = $2 AND to_country = $3 AND name = $4`,
		tenantID, from, to, name)
	return err
}

func (b *Budgets) Rates(ctx context.Context, tenantID string) (budget.Rates, bool, error) {
	var rates budget.Rates
	err := b.pool.QueryRow(ctx, `SELECT rates FROM exchange_rates WHERE tenant_id = $1`, tenantID).Scan(&rates)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, false, nil
	}
	return rates, err == nil, err
}

func (b *Budgets) SaveRates(ctx context.Context, tenantID string, rates budget.Rates) error {
	_, err := b.pool.Exec(ctx, `INSERT INTO exchange_rates (tenant_id, rates) VALUES ($1, $2)
		ON CONFLICT (tenant_id) DO UPDATE SET rates = excluded.rates`, tenantID, rates)
	return err
}
