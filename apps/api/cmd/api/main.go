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
	"github.com/carsblock/api/internal/adapter/postgres"
	"github.com/carsblock/api/internal/config"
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

	var repo orders.Repository = memory.NewOrders()
	if cfg.DatabaseURL != "" {
		pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
		if err != nil {
			return err
		}
		defer pool.Close()
		if err := postgres.Migrate(ctx, pool); err != nil {
			return err
		}
		repo = postgres.NewOrders(pool)
	} else {
		log.Warn("no DATABASE_URL: data is kept in memory and lost on restart")
	}

	var tenants httpapi.TenantResolver = httpapi.DenyAll{}
	if cfg.Development {
		tenants = httpapi.DevHeaderTenants{}
		log.Warn("development mode: X-Tenant-ID is trusted, do not expose this process")
	}

	cities, err := geonames.Load()
	if err != nil {
		return err
	}

	server := &http.Server{
		Addr:              cfg.Addr,
		Handler:           httpapi.NewRouter(orders.NewService(repo), places.NewService(cities), tenants, log),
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
