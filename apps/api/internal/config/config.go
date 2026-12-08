// Package config reads the environment. Defaults are the strict, production ones.
package config

import "errors"

type Config struct {
	Addr        string
	DatabaseURL string
	Development bool
	// Demo is a public showcase: data lives in memory and the passwords are known.
	Demo bool
}

func Load(getenv func(string) string) (Config, error) {
	cfg := Config{
		Addr:        getenv("API_ADDR"),
		DatabaseURL: getenv("DATABASE_URL"),
		Development: getenv("APP_ENV") == "development",
		Demo:        getenv("DEMO") == "true",
	}
	if cfg.Addr == "" {
		cfg.Addr = "127.0.0.1:8180"
	}
	if cfg.Demo && cfg.DatabaseURL != "" {
		return Config{}, errors.New("DEMO=true must not be combined with DATABASE_URL")
	}
	if cfg.DatabaseURL == "" && !cfg.Development && !cfg.Demo {
		return Config{}, errors.New("DATABASE_URL is required unless APP_ENV=development or DEMO=true")
	}
	return cfg, nil
}
