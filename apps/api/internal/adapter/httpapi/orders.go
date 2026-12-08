package httpapi

import (
	"net/http"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/accounts"
)

type money struct {
	AmountMinor int64  `json:"amountMinor"`
	Currency    string `json:"currency"`
}

type orderFields struct {
	ClientName  string `json:"clientName"`
	Vehicle     string `json:"vehicle"`
	VIN         string `json:"vin,omitempty"`
	Origin      string `json:"origin"`
	Destination string `json:"destination"`

	OriginPlaceID      string `json:"originPlaceId,omitempty"`
	DestinationPlaceID string `json:"destinationPlaceId,omitempty"`
}

type newOrder struct {
	orderFields
	Price money `json:"price"`
}

type orderView struct {
	ID     string `json:"id"`
	Number int64  `json:"number"`
	orderFields
	// Absent, not zero, when the role may not see prices.
	Price              *money         `json:"price,omitempty"`
	Driver             *named         `json:"driver,omitempty"`
	Status             order.Status   `json:"status"`
	AllowedTransitions []order.Status `json:"allowedTransitions"`
	CanAssignDriver    bool           `json:"canAssignDriver"`
	CreatedAt          time.Time      `json:"createdAt"`
	// Present only for cities picked from the dictionary.
	OriginPoint      *point `json:"originPoint,omitempty"`
	DestinationPoint *point `json:"destinationPoint,omitempty"`
}

type point struct {
	Lat float64 `json:"lat"`
	Lon float64 `json:"lon"`
}

func (h *handler) point(placeID string) *point {
	found, ok := h.Places.Find(placeID)
	if !ok {
		return nil
	}
	return &point{Lat: found.Lat, Lon: found.Lon}
}

// view is the only way an order leaves the API, so hidden fields are decided here.
func (h *handler) view(o order.Order, actor access.Actor) orderView {
	v := orderView{
		ID:     o.ID,
		Number: o.Number,
		orderFields: orderFields{
			ClientName: o.ClientName, Vehicle: o.Vehicle, VIN: o.VIN, Origin: o.Origin, Destination: o.Destination,
			OriginPlaceID: o.OriginPlaceID, DestinationPlaceID: o.DestinationPlaceID,
		},
		Status:             o.Status,
		AllowedTransitions: o.TransitionsFor(actor),
		CanAssignDriver:    o.AssignableBy(actor),
		CreatedAt:          o.CreatedAt,
		OriginPoint:        h.point(o.OriginPlaceID),
		DestinationPoint:   h.point(o.DestinationPlaceID),
	}
	if actor.Can(access.SeePrices) {
		v.Price = &money{AmountMinor: o.Price.AmountMinor, Currency: o.Price.Currency}
	}
	if o.DriverID != "" {
		v.Driver = &named{o.DriverID, o.DriverName}
	}
	return v
}

type placeView struct {
	ID          string  `json:"id"`
	Name        string  `json:"name"`
	CountryCode string  `json:"countryCode"`
	Lat         float64 `json:"lat"`
	Lon         float64 `json:"lon"`
}

func (h *handler) searchPlaces(w http.ResponseWriter, r *http.Request, _ accounts.Principal) {
	found := h.Places.Search(r.URL.Query().Get("q"), r.URL.Query().Get("lang"))
	items := make([]placeView, 0, len(found))
	for _, p := range found {
		items = append(items, placeView(p))
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

func (h *handler) listOrders(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	status := order.Status(r.URL.Query().Get("status"))
	if status != "" && !status.Valid() {
		reply(w, http.StatusBadRequest, apiError{Code: "bad_request", Message: "unknown status"})
		return
	}
	found, err := h.Orders.List(r.Context(), me.Actor, status)
	if err != nil {
		h.fail(w, r, err)
		return
	}
	items := make([]orderView, 0, len(found))
	for _, o := range found {
		items = append(items, h.view(o, me.Actor))
	}
	reply(w, http.StatusOK, map[string]any{"items": items})
}

func (h *handler) createOrder(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body newOrder
	if !decode(w, r, &body) {
		return
	}
	created, err := h.Orders.Create(r.Context(), me.Actor, order.Draft{
		ClientName: body.ClientName, Vehicle: body.Vehicle, VIN: body.VIN, Origin: body.Origin,
		Destination:   body.Destination,
		OriginPlaceID: body.OriginPlaceID, DestinationPlaceID: body.DestinationPlaceID,
		Price: order.Money{AmountMinor: body.Price.AmountMinor, Currency: body.Price.Currency},
	})
	h.one(w, r, me, http.StatusCreated, created, err)
}

func (h *handler) getOrder(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	found, err := h.Orders.Get(r.Context(), me.Actor, r.PathValue("id"))
	h.one(w, r, me, http.StatusOK, found, err)
}

func (h *handler) changeStatus(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		Status order.Status `json:"status"`
	}
	if !decode(w, r, &body) {
		return
	}
	changed, err := h.Orders.ChangeStatus(r.Context(), me.Actor, r.PathValue("id"), body.Status)
	h.one(w, r, me, http.StatusOK, changed, err)
}

func (h *handler) assignDriver(w http.ResponseWriter, r *http.Request, me accounts.Principal) {
	var body struct {
		DriverID string `json:"driverId"`
	}
	if !decode(w, r, &body) {
		return
	}
	assigned, err := h.Orders.AssignDriver(r.Context(), me.Actor, r.PathValue("id"), body.DriverID)
	h.one(w, r, me, http.StatusOK, assigned, err)
}

func (h *handler) one(w http.ResponseWriter, r *http.Request, me accounts.Principal, status int, o order.Order, err error) {
	if err != nil {
		h.fail(w, r, err)
		return
	}
	reply(w, status, h.view(o, me.Actor))
}
