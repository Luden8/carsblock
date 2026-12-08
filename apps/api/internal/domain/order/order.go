// Package order is the transport order of one car. It knows nothing about HTTP or storage.
package order

import (
	"errors"
	"regexp"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/carsblock/api/internal/domain/access"
)

var (
	ErrNotFound            = errors.New("order not found")
	ErrForbiddenTransition = errors.New("status transition is not allowed")
	ErrConflict            = errors.New("order was changed concurrently")
)

type Status string

const (
	StatusNew       Status = "new"
	StatusAssigned  Status = "assigned"
	StatusInTransit Status = "in_transit"
	StatusDelivered Status = "delivered"
	StatusCancelled Status = "cancelled"
)

var transitions = map[Status][]Status{
	StatusNew:       {StatusAssigned, StatusCancelled},
	StatusAssigned:  {StatusInTransit, StatusCancelled},
	StatusInTransit: {StatusDelivered},
	StatusDelivered: {},
	StatusCancelled: {},
}

func (s Status) Valid() bool {
	_, ok := transitions[s]
	return ok
}

// Next lists the statuses an order may move to. The result is never nil.
func (s Status) Next() []Status { return append([]Status{}, transitions[s]...) }

func (s Status) CanBecome(to Status) bool { return slices.Contains(transitions[s], to) }

// Money keeps amounts in minor units to avoid floating point rounding.
type Money struct {
	AmountMinor int64
	Currency    string
}

var currencies = []string{"USD", "KGS", "KZT", "RUB", "AED"}

// Draft is what a user submits.
type Draft struct {
	ClientName  string
	Vehicle     string
	VIN         string
	Origin      string
	Destination string
	// Dictionary ids of the cities. Empty when the name was typed by hand.
	OriginPlaceID      string
	DestinationPlaceID string
	Price              Money
}

type Order struct {
	ID       string
	TenantID string
	Number   int64
	Draft
	Status    Status
	CreatedAt time.Time
	// Empty until a driver is assigned. The name is kept as it was at assignment.
	DriverID   string
	DriverName string
}

// AssignableBy tells whether the actor may choose or replace the driver now.
func (o Order) AssignableBy(a access.Actor) bool {
	return a.Can(access.AssignDrivers) && (o.Status == StatusNew || o.Status == StatusAssigned)
}

// TransitionsFor lists the status changes this actor may make. "assigned" is never
// listed: it only happens by assigning a driver.
func (o Order) TransitionsFor(a access.Actor) []Status {
	allowed := []Status{}
	for _, to := range o.Status.Next() {
		moving := to == StatusInTransit || to == StatusDelivered
		office := moving && a.Can(access.ChangeStatuses) || to == StatusCancelled && a.Can(access.CancelOrders)
		// Driving an assigned order is the driver's job, no setting is needed for it.
		own := moving && a.Role == access.Driver && o.DriverID == a.UserID
		if office || own {
			allowed = append(allowed, to)
		}
	}
	return allowed
}

// Validation codes. Clients translate them, the domain speaks no human language.
const (
	Required = "required"
	TooLong  = "too_long"
	Invalid  = "invalid"
)

type ValidationError struct{ Fields map[string]string }

func (e *ValidationError) Error() string { return "order is invalid" }

// Right-hand drive imports often have a chassis number instead of a 17 character VIN.
var vinPattern = regexp.MustCompile(`^[A-Z0-9-]{5,20}$`)

var placeIDPattern = regexp.MustCompile(`^[0-9]{1,12}$`)

const maxText = 200

func New(id, tenantID string, draft Draft, now time.Time) (Order, error) {
	draft.ClientName = strings.TrimSpace(draft.ClientName)
	draft.Vehicle = strings.TrimSpace(draft.Vehicle)
	draft.Origin = strings.TrimSpace(draft.Origin)
	draft.Destination = strings.TrimSpace(draft.Destination)
	draft.VIN = strings.ToUpper(strings.TrimSpace(draft.VIN))

	fields := map[string]string{}
	required := []struct{ field, value string }{
		{"clientName", draft.ClientName},
		{"vehicle", draft.Vehicle},
		{"origin", draft.Origin},
		{"destination", draft.Destination},
	}
	for _, r := range required {
		switch {
		case r.value == "":
			fields[r.field] = Required
		case utf8.RuneCountInString(r.value) > maxText:
			fields[r.field] = TooLong
		}
	}
	if draft.VIN != "" && !vinPattern.MatchString(draft.VIN) {
		fields["vin"] = Invalid
	}
	if draft.OriginPlaceID != "" && !placeIDPattern.MatchString(draft.OriginPlaceID) {
		fields["origin"] = Invalid
	}
	if draft.DestinationPlaceID != "" && !placeIDPattern.MatchString(draft.DestinationPlaceID) {
		fields["destination"] = Invalid
	}
	if draft.Price.AmountMinor <= 0 {
		fields["amount"] = Invalid
	}
	if !slices.Contains(currencies, draft.Price.Currency) {
		fields["currency"] = Invalid
	}
	if len(fields) > 0 {
		return Order{}, &ValidationError{Fields: fields}
	}

	return Order{ID: id, TenantID: tenantID, Draft: draft, Status: StatusNew, CreatedAt: now}, nil
}
