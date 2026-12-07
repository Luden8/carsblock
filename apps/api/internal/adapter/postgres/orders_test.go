package postgres_test

import (
	"context"
	"os"
	"testing"

	"github.com/carsblock/api/internal/adapter/postgres"
	"github.com/carsblock/api/internal/adapter/repotest"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestOrdersContract(t *testing.T) {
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
	// Every case uses fresh tenant ids, so the database is not truncated.
	repotest.Run(t, func(*testing.T) orders.Repository { return postgres.NewOrders(pool) })
}
