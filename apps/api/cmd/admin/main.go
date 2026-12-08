// Command admin is the platform administrator's tool: it connects and blocks companies
// and restores access.
// It talks to the database directly, so only people with DATABASE_URL can use it.
package main

import (
	"context"
	"errors"
	"flag"
	"fmt"
	"os"
	"time"

	"github.com/carsblock/api/internal/adapter/password"
	"github.com/carsblock/api/internal/adapter/postgres"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/jackc/pgx/v5/pgxpool"
)

const usage = `usage:
  admin create-company -name "Компания" -owner "Имя" -login owner@example.com
  admin list-companies
  admin disable-company -id <uuid>
  admin enable-company -id <uuid>
  admin reset-password -login owner@example.com`

func main() {
	if err := run(os.Args[1:]); err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
}

func run(args []string) error {
	if len(args) == 0 {
		return errors.New(usage)
	}
	flags := flag.NewFlagSet(args[0], flag.ContinueOnError)
	name := flags.String("name", "", "company name")
	owner := flags.String("owner", "", "owner name")
	login := flags.String("login", "", "email or phone")
	id := flags.String("id", "", "company id")
	if err := flags.Parse(args[1:]); err != nil {
		return err
	}

	url := os.Getenv("DATABASE_URL")
	if url == "" {
		return errors.New("DATABASE_URL is required")
	}
	ctx := context.Background()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err := postgres.Migrate(ctx, pool); err != nil {
		return err
	}
	service := accounts.NewService(postgres.NewAccounts(pool), password.NewArgon2id(), time.Now)

	switch args[0] {
	case "create-company":
		company, invite, err := service.CreateCompany(ctx, *name, *owner, *login)
		if err != nil {
			return err
		}
		fmt.Printf("company %s\nowner invite (72h, one use): %s\n", company.ID, inviteURL(invite))
	case "reset-password":
		invite, err := service.RecoverAccess(ctx, *login)
		if err != nil {
			return err
		}
		fmt.Printf("new password link (72h, one use): %s\n", inviteURL(invite))
	case "list-companies":
		companies, err := service.Companies(ctx)
		if err != nil {
			return err
		}
		for _, c := range companies {
			fmt.Printf("%s  active=%v  %s\n", c.ID, c.Active, c.Name)
		}
	case "disable-company", "enable-company":
		return service.SetCompanyActive(ctx, *id, args[0] == "enable-company")
	default:
		return errors.New(usage)
	}
	return nil
}

func inviteURL(token string) string {
	web := os.Getenv("WEB_URL")
	if web == "" {
		web = "http://127.0.0.1:3200"
	}
	return web + "/invite#" + token
}
