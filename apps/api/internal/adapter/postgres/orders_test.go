package postgres_test

import (
	"context"
	"os"
	"testing"

	"github.com/carsblock/api/internal/adapter/postgres"
	"github.com/carsblock/api/internal/adapter/repotest"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/jackc/pgx/v5/pgxpool"
)

func connect(t *testing.T) *pgxpool.Pool {
	t.Helper()
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("TEST_DATABASE_URL is not set")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if err := postgres.Migrate(ctx, pool); err != nil {
		t.Fatal(err)
	}
	return pool
}

// Every case uses fresh ids, so the database is not truncated.
func TestOrdersContract(t *testing.T) {
	pool := connect(t)
	repotest.Run(t, func(*testing.T) orders.Repository { return postgres.NewOrders(pool) })
}

func TestAccountsContract(t *testing.T) {
	pool := connect(t)
	repotest.RunAccounts(t, func(*testing.T) accounts.Store { return postgres.NewAccounts(pool) })
}

func TestBudgetsContract(t *testing.T) {
	pool := connect(t)
	repotest.RunBudgets(t, func(*testing.T) budgets.Repository { return postgres.NewBudgets(pool) })
}
