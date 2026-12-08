// Package postgres stores orders in PostgreSQL. Every query filters by tenant_id.
package postgres

import (
	"context"
	"errors"

	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Orders struct{ pool *pgxpool.Pool }

func NewOrders(pool *pgxpool.Pool) *Orders { return &Orders{pool: pool} }

const columns = `tenant_id::text, id::text, number, client_name, vehicle, vin, origin, destination,
	amount_minor, currency, status, created_at, origin_place_id, destination_place_id,
	coalesce(driver_id::text, ''), driver_name`

func scan(row pgx.Row) (order.Order, error) {
	var o order.Order
	err := row.Scan(&o.TenantID, &o.ID, &o.Number, &o.ClientName, &o.Vehicle, &o.VIN, &o.Origin, &o.Destination,
		&o.Price.AmountMinor, &o.Price.Currency, &o.Status, &o.CreatedAt,
		&o.OriginPlaceID, &o.DestinationPlaceID, &o.DriverID, &o.DriverName)
	o.CreatedAt = o.CreatedAt.UTC()
	return o, err
}

func (r *Orders) Create(ctx context.Context, o order.Order) (order.Order, error) {
	err := pgx.BeginFunc(ctx, r.pool, func(tx pgx.Tx) error {
		err := tx.QueryRow(ctx, `INSERT INTO order_counters (tenant_id, last) VALUES ($1, 1)
			ON CONFLICT (tenant_id) DO UPDATE SET last = order_counters.last + 1
			RETURNING last`, o.TenantID).Scan(&o.Number)
		if err != nil {
			return err
		}
		_, err = tx.Exec(ctx, `INSERT INTO orders (tenant_id, id, number, client_name, vehicle, vin, origin,
			destination, amount_minor, currency, status, created_at, origin_place_id, destination_place_id)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
			o.TenantID, o.ID, o.Number, o.ClientName, o.Vehicle, o.VIN, o.Origin, o.Destination,
			o.Price.AmountMinor, o.Price.Currency, o.Status, o.CreatedAt,
			o.OriginPlaceID, o.DestinationPlaceID)
		return err
	})
	if err != nil {
		return order.Order{}, err
	}
	return o, nil
}

func (r *Orders) Get(ctx context.Context, tenantID, id string) (order.Order, error) {
	if uuid.Validate(id) != nil {
		return order.Order{}, order.ErrNotFound
	}
	o, err := scan(r.pool.QueryRow(ctx, `SELECT `+columns+` FROM orders WHERE tenant_id = $1 AND id = $2`, tenantID, id))
	if errors.Is(err, pgx.ErrNoRows) {
		return order.Order{}, order.ErrNotFound
	}
	return o, err
}

func (r *Orders) List(ctx context.Context, tenantID string, filter orders.Filter) ([]order.Order, error) {
	rows, err := r.pool.Query(ctx, `SELECT `+columns+` FROM orders
		WHERE tenant_id = $1 AND ($2 = '' OR status = $2) AND ($3 = '' OR driver_id::text = $3)
		ORDER BY created_at DESC, number DESC`, tenantID, string(filter.Status), filter.DriverID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := []order.Order{}
	for rows.Next() {
		o, err := scan(rows)
		if err != nil {
			return nil, err
		}
		result = append(result, o)
	}
	return result, rows.Err()
}

func (r *Orders) UpdateStatus(ctx context.Context, tenantID, id string, from, to order.Status) error {
	tag, err := r.pool.Exec(ctx, `UPDATE orders SET status = $4 WHERE tenant_id = $1 AND id = $2 AND status = $3`,
		tenantID, id, from, to)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return order.ErrConflict
	}
	return nil
}

func (r *Orders) Assign(ctx context.Context, tenantID, id string, from order.Status, driverID, driverName string) error {
	tag, err := r.pool.Exec(ctx, `UPDATE orders SET status = 'assigned', driver_id = $4, driver_name = $5
		WHERE tenant_id = $1 AND id = $2 AND status = $3`, tenantID, id, from, driverID, driverName)
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return order.ErrConflict
	}
	return nil
}
