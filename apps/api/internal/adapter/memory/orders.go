// Package memory is the storage used by tests and local runs without a database.
package memory

import (
	"context"
	"slices"
	"sync"

	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/orders"
)

type Orders struct {
	mu       sync.RWMutex
	byTenant map[string][]order.Order
}

func NewOrders() *Orders { return &Orders{byTenant: map[string][]order.Order{}} }

func (r *Orders) Create(_ context.Context, o order.Order) (order.Order, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	o.Number = int64(len(r.byTenant[o.TenantID]) + 1)
	r.byTenant[o.TenantID] = append(r.byTenant[o.TenantID], o)
	return o, nil
}

func (r *Orders) Get(_ context.Context, tenantID, id string) (order.Order, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	for _, o := range r.byTenant[tenantID] {
		if o.ID == id {
			return o, nil
		}
	}
	return order.Order{}, order.ErrNotFound
}

func (r *Orders) List(_ context.Context, tenantID string, filter orders.Filter) ([]order.Order, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	result := []order.Order{}
	for _, o := range r.byTenant[tenantID] {
		if (filter.Status == "" || o.Status == filter.Status) && (filter.DriverID == "" || o.DriverID == filter.DriverID) {
			result = append(result, o)
		}
	}
	slices.SortStableFunc(result, func(a, b order.Order) int {
		if c := b.CreatedAt.Compare(a.CreatedAt); c != 0 {
			return c
		}
		return int(b.Number - a.Number)
	})
	return result, nil
}

func (r *Orders) UpdateStatus(_ context.Context, tenantID, id string, from, to order.Status) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i, o := range r.byTenant[tenantID] {
		if o.ID == id && o.Status == from {
			r.byTenant[tenantID][i].Status = to
			return nil
		}
	}
	return order.ErrConflict
}

func (r *Orders) Assign(_ context.Context, tenantID, id string, from order.Status, driverID, driverName string) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	for i, o := range r.byTenant[tenantID] {
		if o.ID == id && o.Status == from {
			stored := &r.byTenant[tenantID][i]
			stored.Status, stored.DriverID, stored.DriverName = order.StatusAssigned, driverID, driverName
			return nil
		}
	}
	return order.ErrConflict
}
