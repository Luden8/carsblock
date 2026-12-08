package order_test

import (
	"errors"
	"maps"
	"strings"
	"testing"
	"time"

	"github.com/carsblock/api/internal/domain/order"
)

func draft() order.Draft {
	return order.Draft{
		ClientName:  "  ИП Асанов ",
		Vehicle:     "Lexus GX 470",
		VIN:         "uzj120-0012345",
		Origin:      "Алматы",
		Destination: "Ош",
		Price:       order.Money{AmountMinor: 6_500_000, Currency: "KGS"},
	}
}

func TestNewOrder(t *testing.T) {
	now := time.Date(2026, 12, 1, 9, 0, 0, 0, time.UTC)

	got, err := order.New("id-1", "tenant-1", draft(), now)
	if err != nil {
		t.Fatalf("New: %v", err)
	}
	if got.Status != order.StatusNew || got.TenantID != "tenant-1" || !got.CreatedAt.Equal(now) {
		t.Errorf("unexpected order: %+v", got)
	}
	if got.ClientName != "ИП Асанов" || got.VIN != "UZJ120-0012345" {
		t.Errorf("fields are not normalized: %q %q", got.ClientName, got.VIN)
	}
}

func TestNewOrderValidation(t *testing.T) {
	cases := map[string]struct {
		field  string
		mutate func(*order.Draft)
	}{
		"too long client":   {"clientName", func(d *order.Draft) { d.ClientName = strings.Repeat("я", 201) }},
		"empty client":      {"clientName", func(d *order.Draft) { d.ClientName = "  " }},
		"empty vehicle":     {"vehicle", func(d *order.Draft) { d.Vehicle = "" }},
		"empty origin":      {"origin", func(d *order.Draft) { d.Origin = "" }},
		"empty destination": {"destination", func(d *order.Draft) { d.Destination = "" }},
		"bad vin":           {"vin", func(d *order.Draft) { d.VIN = "не номер" }},
		"zero amount":       {"amount", func(d *order.Draft) { d.Price.AmountMinor = 0 }},
		"unknown currency":  {"currency", func(d *order.Draft) { d.Price.Currency = "BTC" }},
	}
	for name, tc := range cases {
		t.Run(name, func(t *testing.T) {
			d := draft()
			tc.mutate(&d)
			_, err := order.New("id", "tenant", d, time.Now())
			var invalid *order.ValidationError
			if !errors.As(err, &invalid) || invalid.Fields[tc.field] == "" {
				t.Fatalf("want error on field %q, got %v", tc.field, err)
			}
		})
	}
}

// The client translates codes, so the domain must not return sentences.
func TestValidationReturnsCodes(t *testing.T) {
	d := draft()
	d.ClientName, d.Vehicle, d.VIN = "", strings.Repeat("a", 201), "!"
	_, err := order.New("id", "tenant", d, time.Now())
	var invalid *order.ValidationError
	if !errors.As(err, &invalid) {
		t.Fatal(err)
	}
	want := map[string]string{"clientName": order.Required, "vehicle": order.TooLong, "vin": order.Invalid}
	if !maps.Equal(invalid.Fields, want) {
		t.Errorf("got %v", invalid.Fields)
	}
}

func TestStatusTransitions(t *testing.T) {
	all := []order.Status{order.StatusNew, order.StatusAssigned, order.StatusInTransit, order.StatusDelivered, order.StatusCancelled}
	allowed := map[order.Status]map[order.Status]bool{
		order.StatusNew:       {order.StatusAssigned: true, order.StatusCancelled: true},
		order.StatusAssigned:  {order.StatusInTransit: true, order.StatusCancelled: true},
		order.StatusInTransit: {order.StatusDelivered: true},
	}
	for _, from := range all {
		for _, to := range all {
			if got := from.CanBecome(to); got != allowed[from][to] {
				t.Errorf("%s -> %s: got %v", from, to, got)
			}
		}
	}
}
