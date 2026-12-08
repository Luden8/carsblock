// Package devseed fills an in-memory API with demo accounts and orders.
// cmd/api calls it only without a database: in development or with DEMO=true.
package devseed

import (
	"context"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/budget"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
)

// Password of every demo account.
const Password = "demo-password"

func Run(ctx context.Context, people *accounts.Service, transport *orders.Service, forecasts *budgets.Service) error {
	join := func(invite string) (access.Actor, error) {
		token, err := people.AcceptInvite(ctx, invite, Password)
		if err != nil {
			return access.Actor{}, err
		}
		me, err := people.Authenticate(ctx, token)
		return me.Actor, err
	}
	company := func(name, ownerName, login string) (access.Actor, error) {
		_, invite, err := people.CreateCompany(ctx, name, ownerName, login)
		if err != nil {
			return access.Actor{}, err
		}
		return join(invite)
	}

	owner, err := company("Демо Логистик", "Айбек", "owner@demo.test")
	if err != nil {
		return err
	}
	if _, err := company("Другая компания", "Тимур", "other@demo.test"); err != nil {
		return err
	}
	member := func(name, login string, role access.Role) (access.Actor, error) {
		_, invite, err := people.Invite(ctx, owner, name, login, role)
		if err != nil {
			return access.Actor{}, err
		}
		return join(invite)
	}
	if _, err := member("Гульнара", "logist@demo.test", access.Logist); err != nil {
		return err
	}
	nurlan, err := member("Нурлан", "+996555000001", access.Driver)
	if err != nil {
		return err
	}
	erlan, err := member("Эрлан", "+996555000002", access.Driver)
	if err != nil {
		return err
	}

	for _, tariff := range tariffs() {
		if err := forecasts.SaveTariff(ctx, owner, tariff); err != nil {
			return err
		}
	}

	// GeoNames ids, so that demo orders show up on the map.
	placeIDs := map[string]string{
		"Дубай":       "292223",
		"Алматы":      "1526384",
		"Владивосток": "2013348",
		"Бишкек":      "1528675",
		"Бусан":       "1838524",
		"Новосибирск": "1496747",
		"Джебель-Али": "291831",
		"Эр-Рияд":     "108410",
		"Тбилиси":     "611717",
		"Астана":      "1526273",
		"Поти":        "612366",
		"Ош":          "1527534",
		"Ташкент":     "1512569",
	}
	var nobody access.Actor
	delivered := []order.Status{order.StatusInTransit, order.StatusDelivered}
	onTheWay := []order.Status{order.StatusInTransit}
	rows := []struct {
		client, vehicle, vin, from, to string
		amount                         int64
		currency                       string
		driver                         access.Actor
		steps                          []order.Status
	}{
		// Oldest first: lists show the newest on top.
		{"Gulf Motors LLC", "Toyota Land Cruiser 300", "", "Дубай", "Алматы", 5200, "USD", erlan, delivered},
		{"ИП Садыкова", "Toyota Prius 2020", "ZVW50-6123456", "Владивосток", "Бишкек", 120000, "RUB", nurlan, delivered},
		{"ОсОО «Автоимпорт»", "Kia K5 2023", "", "Бусан", "Бишкек", 2600, "USD", nobody, []order.Status{order.StatusCancelled}},
		{"ИП Садыкова", "Honda Fit 2019", "GP5-3012345", "Новосибирск", "Бишкек", 48000, "RUB", nurlan, delivered},
		{"Gulf Motors LLC", "Nissan Patrol 2023", "", "Джебель-Али", "Эр-Рияд", 4200, "AED", erlan, onTheWay},
		{"ТОО «Караван Авто»", "Chevrolet Tahoe 2021", "", "Тбилиси", "Астана", 2900, "USD", erlan, onTheWay},
		{"ТОО «Караван Авто»", "Hyundai Sonata 2021", "KMHL14JA5MA000001", "Поти", "Алматы", 2100, "USD", nurlan, onTheWay},
		{"ИП Асанов", "Mazda CX-5 2022", "", "Бишкек", "Ош", 35000, "KGS", erlan, nil},
		{"ИП Асанов", "Lexus GX 470", "UZJ120-0012345", "Алматы", "Ош", 65000, "KGS", nurlan, nil},
		{"ИП Садыкова", "Subaru Forester 2018", "SK9-012345", "Новосибирск", "Алматы", 52000, "RUB", nobody, nil},
		{"Gulf Motors LLC", "Mercedes-Benz G 63", "", "Дубай", "Ташкент", 6100, "USD", nobody, nil},
		{"ОсОО «Автоимпорт»", "Toyota Camry 2022", "", "Дубай", "Бишкек", 1850, "USD", nobody, nil},
	}
	for _, r := range rows {
		o, err := transport.Create(ctx, owner, order.Draft{
			ClientName: r.client, Vehicle: r.vehicle, VIN: r.vin, Origin: r.from, Destination: r.to,
			OriginPlaceID: placeIDs[r.from], DestinationPlaceID: placeIDs[r.to],
			Price: order.Money{AmountMinor: r.amount * 100, Currency: r.currency},
		})
		if err != nil {
			return err
		}
		if r.driver.UserID != "" {
			if _, err := transport.AssignDriver(ctx, owner, o.ID, r.driver.UserID); err != nil {
				return err
			}
		}
		for _, status := range r.steps {
			if _, err := transport.ChangeStatus(ctx, owner, o.ID, status); err != nil {
				return err
			}
		}
	}
	return nil
}

// tariffs are invented numbers for the demo, not market prices.
func tariffs() []budget.Tariff {
	line := func(kind budget.Kind, title string, amount int64, currency string) budget.Line {
		return budget.Line{Kind: kind, Title: title, Amount: budget.Money{AmountMinor: amount * 100, Currency: currency}}
	}
	freight := func(amount int64, currency string) budget.Line {
		return line(budget.Freight, "Перевозка автовозом", amount, currency)
	}
	byClient := func(l budget.Line) budget.Line { l.ByClient = true; return l }
	leg := func(mode budget.Mode, country string, days int, l budget.Line) budget.Line {
		l.Mode, l.Country, l.Days = mode, country, days
		return l
	}
	return []budget.Tariff{
		{From: "AE", To: "KG", Name: "Паром через Каспий", Lines: []budget.Line{
			leg(budget.Ferry, "IR", 2, line(budget.Transit, "Паром ОАЭ — Иран", 250, "USD")),
			leg(budget.Truck, "IR", 4, freight(500, "USD")),
			leg(budget.Ferry, "KZ", 4, line(budget.Transit, "Паром через Каспий", 300, "USD")),
			leg(budget.Truck, "KZ", 5, line(budget.Freight, "Автовоз по Казахстану", 400, "USD")),
			line(budget.Border, "Пограничные переходы", 120, "USD"),
			byClient(line(budget.Customs, "Брокер и СВХ", 25000, "KGS")),
		}},
		{From: "AE", To: "KG", Name: "Через Туркменистан", Lines: []budget.Line{
			leg(budget.Ferry, "IR", 2, line(budget.Transit, "Паром ОАЭ — Иран", 250, "USD")),
			leg(budget.Truck, "IR", 5, freight(550, "USD")),
			leg(budget.Truck, "TM", 2, line(budget.Freight, "Автовоз по Туркменистану", 450, "USD")),
			leg(budget.Truck, "UZ", 2, line(budget.Freight, "Автовоз по Узбекистану", 300, "USD")),
			line(budget.Border, "Пограничные переходы", 200, "USD"),
			byClient(line(budget.Customs, "Брокер и СВХ", 25000, "KGS")),
		}},
		{From: "AE", To: "KG", Name: "Морем через Китай", Lines: []budget.Line{
			leg(budget.Sea, "CN", 22, line(budget.Transit, "Контейнер до порта в Китае", 1100, "USD")),
			leg(budget.Truck, "CN", 8, line(budget.Freight, "Автовоз по Китаю", 900, "USD")),
			line(budget.Border, "Пограничные переходы", 150, "USD"),
			byClient(line(budget.Customs, "Брокер и СВХ", 25000, "KGS")),
		}},
		{From: "AE", To: "KZ", Lines: []budget.Line{
			freight(2900, "USD"), line(budget.Transit, "Транзит", 600, "USD"), line(budget.Border, "Пограничные переходы", 250, "USD"),
		}},
		{From: "AE", To: "UZ", Lines: []budget.Line{
			freight(3300, "USD"), line(budget.Transit, "Транзит", 700, "USD"), line(budget.Border, "Пограничные переходы", 300, "USD"),
		}},
		{From: "AE", To: "SA", Lines: []budget.Line{freight(2300, "AED"), line(budget.Border, "Пограничный сбор", 400, "AED")}},
		{From: "GE", To: "KZ", Lines: []budget.Line{
			freight(1200, "USD"), line(budget.Transit, "Паром через Каспий", 450, "USD"), line(budget.Border, "Пограничные переходы", 150, "USD"),
		}},
		{From: "KR", To: "KG", Lines: []budget.Line{
			freight(1400, "USD"), line(budget.Transit, "Море и транзит через Китай", 500, "USD"), line(budget.Border, "Пограничные переходы", 150, "USD"),
		}},
		{From: "KZ", To: "KG", Lines: []budget.Line{freight(30000, "KGS"), line(budget.Border, "Пункт пропуска", 3000, "KGS")}},
		{From: "KG", To: "KG", Lines: []budget.Line{freight(18000, "KGS")}},
		{From: "RU", To: "KG", Lines: []budget.Line{freight(25000, "RUB"), line(budget.Border, "Пограничные переходы", 3000, "RUB")}},
		{From: "RU", To: "KZ", Lines: []budget.Line{freight(30000, "RUB"), line(budget.Border, "Пограничный переход", 2000, "RUB")}},
	}
}
