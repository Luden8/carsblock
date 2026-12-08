package devseed_test

import (
	"context"
	"testing"
	"time"

	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/adapter/password"
	"github.com/carsblock/api/internal/devseed"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/orders"
)

// Демо-аккаунты из README должны входить с настоящим хешированием.
func TestDemoAccountsWork(t *testing.T) {
	ctx := context.Background()
	people := accounts.NewService(memory.NewAccounts(), password.NewArgon2id(), time.Now)
	transport := orders.NewService(memory.NewOrders(), people)
	if err := devseed.Run(ctx, people, transport); err != nil {
		t.Fatal(err)
	}
	for login, visible := range map[string]int{"owner@demo.test": 5, "logist@demo.test": 5, "+996555000001": 3, "+996555000002": 1, "other@demo.test": 0} {
		token, err := people.Login(ctx, login, devseed.Password)
		if err != nil {
			t.Fatalf("%s: %v", login, err)
		}
		me, _ := people.Authenticate(ctx, token)
		list, err := transport.List(ctx, me.Actor, "")
		if err != nil || len(list) != visible {
			t.Errorf("%s sees %d, want %d (%v)", login, len(list), visible, err)
		}
	}
}
