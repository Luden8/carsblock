// Package config reads the environment. Defaults are the strict, production ones.
package config

import "errors"

type Config struct {
	Addr        string
	DatabaseURL string
	Development bool
}

func Load(getenv func(string) string) (Config, error) {
	cfg := Config{
		Addr:        getenv("API_ADDR"),
		DatabaseURL: getenv("DATABASE_URL"),
		Development: getenv("APP_ENV") == "development",
	}
	if cfg.Addr == "" {
		cfg.Addr = "127.0.0.1:8180"
	}
	if cfg.DatabaseURL == "" && !cfg.Development {
		return Config{}, errors.New("DATABASE_URL is required unless APP_ENV=development")
	}
	return cfg, nil
}
