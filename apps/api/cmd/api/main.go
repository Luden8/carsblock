package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/carsblock/api/internal/adapter/geonames"
	"github.com/carsblock/api/internal/adapter/httpapi"
	"github.com/carsblock/api/internal/adapter/memory"
	"github.com/carsblock/api/internal/adapter/password"
	"github.com/carsblock/api/internal/adapter/postgres"
	"github.com/carsblock/api/internal/config"
	"github.com/carsblock/api/internal/devseed"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/carsblock/api/internal/usecase/budgets"
	"github.com/carsblock/api/internal/usecase/orders"
	"github.com/carsblock/api/internal/usecase/places"
	"github.com/jackc/pgx/v5/pgxpool"
)

func main() {
	log := slog.New(slog.NewJSONHandler(os.Stdout, nil))
	if err := run(log); err != nil {
		log.Error("stopped", "error", err)
		os.Exit(1)
	}
}

func run(log *slog.Logger) error {
	cfg, err := config.Load(os.Getenv)
	if err != nil {
		return err
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	var orderStore orders.Repository = memory.NewOrders()
	var accountStore accounts.Store = memory.NewAccounts()
	var budgetStore budgets.Repository = memory.NewBudgets()
	if cfg.DatabaseURL != "" {
		pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
		if err != nil {
			return err
		}
		defer pool.Close()
		if err := postgres.Migrate(ctx, pool); err != nil {
			return err
		}
		orderStore, accountStore = postgres.NewOrders(pool), postgres.NewAccounts(pool)
		budgetStore = postgres.NewBudgets(pool)
	}

	people := accounts.NewService(accountStore, password.NewArgon2id(), time.Now)
	transport := orders.NewService(orderStore, people)
	index, err := geonames.Load()
	if err != nil {
		return err
	}
	cities := places.NewService(index)
	forecasts := budgets.NewService(budgetStore, transport, cities, time.Now)
	// config.Load guarantees that no database implies development or an explicit demo.
	if cfg.DatabaseURL == "" {
		log.Warn("no DATABASE_URL: data is in memory and demo accounts with a known password are created")
		if err := devseed.Run(ctx, people, transport, forecasts); err != nil {
			return err
		}
	}

	server := &http.Server{
		Addr: cfg.Addr,
		Handler: httpapi.NewRouter(httpapi.Services{
			Orders: transport, Accounts: people, Places: cities, Budgets: forecasts,
		}, log),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	failed := make(chan error, 1)
	go func() { failed <- server.ListenAndServe() }()
	log.Info("listening", "addr", cfg.Addr)

	select {
	case err := <-failed:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return server.Shutdown(shutdown)
	}
}
