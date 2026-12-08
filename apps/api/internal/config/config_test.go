package config_test

import (
	"testing"

	"github.com/carsblock/api/internal/config"
)

func env(values map[string]string) func(string) string {
	return func(key string) string { return values[key] }
}

func TestDefaultsAreSafe(t *testing.T) {
	// Без APP_ENV процесс считается боевым и без базы не стартует.
	if _, err := config.Load(env(nil)); err == nil {
		t.Fatal("want error without DATABASE_URL")
	}
}

func TestDevelopmentAllowsMemoryStorage(t *testing.T) {
	cfg, err := config.Load(env(map[string]string{"APP_ENV": "development"}))
	if err != nil || !cfg.Development || cfg.Addr != "127.0.0.1:8180" {
		t.Fatalf("%+v %v", cfg, err)
	}
}

func TestDemoRunsWithoutDatabaseOnlyWhenAskedFor(t *testing.T) {
	cfg, err := config.Load(env(map[string]string{"DEMO": "true"}))
	if err != nil || !cfg.Demo || cfg.Development {
		t.Fatalf("%+v %v", cfg, err)
	}
}

func TestDemoNeverTouchesARealDatabase(t *testing.T) {
	// Демо-аккаунты с известным паролем не должны попасть в настоящую базу.
	if _, err := config.Load(env(map[string]string{"DEMO": "true", "DATABASE_URL": "postgres://x"})); err == nil {
		t.Fatal("want error")
	}
}
