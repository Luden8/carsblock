// Package devseed fills an in-memory development API with demo accounts and orders.
// cmd/api calls it only when APP_ENV=development and there is no database.
package devseed

import (
	"context"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/domain/order"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/orders"
)

// Password of every demo account.
const Password = "demo-password"

func Run(ctx context.Context, people *accounts.Service, transport *orders.Service) error {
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

	rows := []struct {
		client, vehicle, vin, from, to string
		amount                         int64
		currency                       string
		driver                         access.Actor
		steps                          []order.Status
	}{
		{"ИП Садыкова", "Honda Fit 2019", "GP5-3012345", "Новосибирск", "Бишкек", 48000, "RUB", nurlan, []order.Status{order.StatusInTransit, order.StatusDelivered}},
		{"Gulf Motors LLC", "Nissan Patrol 2023", "", "Джебель-Али", "Эр-Рияд", 4200, "AED", erlan, []order.Status{order.StatusInTransit}},
		{"TOO «Караван Авто»", "Hyundai Sonata 2021", "KMHL14JA5MA000001", "Поти", "Алматы", 2100, "USD", nurlan, []order.Status{order.StatusInTransit}},
		{"ИП Асанов", "Lexus GX 470", "UZJ120-0012345", "Алматы", "Ош", 65000, "KGS", nurlan, []order.Status{}},
		{"ОсОО «Автоимпорт»", "Toyota Camry 2022", "", "Дубай", "Бишкек", 1850, "USD", access.Actor{}, nil},
	}
	for _, r := range rows {
		o, err := transport.Create(ctx, owner, order.Draft{
			ClientName: r.client, Vehicle: r.vehicle, VIN: r.vin, Origin: r.from, Destination: r.to,
			Price: order.Money{AmountMinor: r.amount * 100, Currency: r.currency},
		})
		if err != nil {
			return err
		}
		if r.driver.UserID == "" {
			continue
		}
		if _, err := transport.AssignDriver(ctx, owner, o.ID, r.driver.UserID); err != nil {
			return err
		}
		for _, status := range r.steps {
			if _, err := transport.ChangeStatus(ctx, owner, o.ID, status); err != nil {
				return err
			}
		}
	}
	return nil
}
