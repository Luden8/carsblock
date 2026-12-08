package postgres

import (
	"context"
	"errors"
	"time"

	"github.com/carsblock/api/internal/domain/access"
	"github.com/carsblock/api/internal/usecase/accounts"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Accounts struct{ pool *pgxpool.Pool }

func NewAccounts(pool *pgxpool.Pool) *Accounts { return &Accounts{pool: pool} }

const memberColumns = `u.id::text, m.company_id::text, u.name, u.login, m.role, m.active, u.password_hash = ''`

const memberFrom = ` FROM memberships m JOIN users u ON u.id = m.user_id JOIN companies c ON c.id = m.company_id `

func scanMember(row pgx.Row, extra ...any) (access.Member, error) {
	var m access.Member
	err := row.Scan(append([]any{&m.UserID, &m.CompanyID, &m.Name, &m.Login, &m.Role, &m.Active, &m.Pending}, extra...)...)
	if errors.Is(err, pgx.ErrNoRows) {
		return access.Member{}, access.ErrMemberNotFound
	}
	return m, err
}

// affected turns "no row matched" into ErrMemberNotFound.
func affected(tag pgconn.CommandTag, err error) error {
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return access.ErrMemberNotFound
	}
	return nil
}

func (a *Accounts) CreateCompany(ctx context.Context, c accounts.Company) error {
	_, err := a.pool.Exec(ctx, `INSERT INTO companies (id, name, active, created_at) VALUES ($1, $2, $3, $4)`,
		c.ID, c.Name, c.Active, c.CreatedAt)
	return err
}

func (a *Accounts) SetCompanyActive(ctx context.Context, id string, active bool) error {
	if uuid.Validate(id) != nil {
		return access.ErrMemberNotFound
	}
	return affected(a.pool.Exec(ctx, `UPDATE companies SET active = $2 WHERE id = $1`, id, active))
}

func (a *Accounts) Companies(ctx context.Context) ([]accounts.Company, error) {
	rows, err := a.pool.Query(ctx, `SELECT id::text, name, active, created_at FROM companies ORDER BY created_at`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[accounts.Company])
}

func (a *Accounts) CreateMember(ctx context.Context, m access.Member) error {
	err := pgx.BeginFunc(ctx, a.pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `INSERT INTO users (id, login, name) VALUES ($1, $2, $3)`, m.UserID, m.Login, m.Name); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `INSERT INTO memberships (company_id, user_id, role, active) VALUES ($1, $2, $3, $4)`,
			m.CompanyID, m.UserID, m.Role, m.Active)
		return err
	})
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.ConstraintName == "users_login_key" {
		return access.ErrLoginTaken
	}
	return err
}

func (a *Accounts) Member(ctx context.Context, companyID, userID string) (access.Member, error) {
	if uuid.Validate(userID) != nil {
		return access.Member{}, access.ErrMemberNotFound
	}
	return scanMember(a.pool.QueryRow(ctx,
		`SELECT `+memberColumns+memberFrom+`WHERE m.company_id = $1 AND m.user_id = $2`, companyID, userID))
}

func (a *Accounts) Members(ctx context.Context, companyID string) ([]access.Member, error) {
	rows, err := a.pool.Query(ctx,
		`SELECT `+memberColumns+memberFrom+`WHERE m.company_id = $1 ORDER BY u.name, u.id`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := []access.Member{}
	for rows.Next() {
		m, err := scanMember(rows)
		if err != nil {
			return nil, err
		}
		result = append(result, m)
	}
	return result, rows.Err()
}

func (a *Accounts) UpdateMember(ctx context.Context, companyID, userID string, role access.Role, active bool) error {
	if uuid.Validate(userID) != nil {
		return access.ErrMemberNotFound
	}
	return affected(a.pool.Exec(ctx, `UPDATE memberships SET role = $3, active = $4 WHERE company_id = $1 AND user_id = $2`,
		companyID, userID, role, active))
}

func (a *Accounts) Credentials(ctx context.Context, login string) (access.Member, string, error) {
	var hash string
	m, err := scanMember(a.pool.QueryRow(ctx,
		`SELECT `+memberColumns+`, u.password_hash`+memberFrom+`WHERE u.login = $1 AND m.active AND c.active`, login), &hash)
	return m, hash, err
}

func (a *Accounts) SetPassword(ctx context.Context, userID, hash string) error {
	return affected(a.pool.Exec(ctx, `UPDATE users SET password_hash = $2 WHERE id = $1`, userID, hash))
}

func (a *Accounts) CreateSession(ctx context.Context, tokenHash []byte, userID, companyID string, expires time.Time) error {
	_, err := a.pool.Exec(ctx, `INSERT INTO sessions (token_hash, user_id, company_id, expires_at) VALUES ($1, $2, $3, $4)`,
		tokenHash, userID, companyID, expires)
	return err
}

func (a *Accounts) Session(ctx context.Context, tokenHash []byte, now time.Time) (accounts.Principal, error) {
	var p accounts.Principal
	err := a.pool.QueryRow(ctx, `SELECT u.id::text, m.company_id::text, m.role, u.name, c.name
		FROM sessions s
		JOIN memberships m ON m.user_id = s.user_id AND m.company_id = s.company_id
		JOIN users u ON u.id = m.user_id
		JOIN companies c ON c.id = m.company_id
		WHERE s.token_hash = $1 AND s.expires_at > $2 AND m.active AND c.active`, tokenHash, now).
		Scan(&p.Actor.UserID, &p.Actor.CompanyID, &p.Actor.Role, &p.Name, &p.Company)
	if errors.Is(err, pgx.ErrNoRows) {
		return accounts.Principal{}, access.ErrUnauthenticated
	}
	return p, err
}

func (a *Accounts) DeleteSession(ctx context.Context, tokenHash []byte) error {
	_, err := a.pool.Exec(ctx, `DELETE FROM sessions WHERE token_hash = $1`, tokenHash)
	return err
}

func (a *Accounts) DeleteSessions(ctx context.Context, userID string) error {
	_, err := a.pool.Exec(ctx, `DELETE FROM sessions WHERE user_id = $1`, userID)
	return err
}

func (a *Accounts) ReplaceInvite(ctx context.Context, tokenHash []byte, userID, companyID string, expires time.Time) error {
	_, err := a.pool.Exec(ctx, `INSERT INTO invites (token_hash, user_id, company_id, expires_at) VALUES ($1, $2, $3, $4)
		ON CONFLICT (user_id) DO UPDATE SET token_hash = excluded.token_hash, expires_at = excluded.expires_at`,
		tokenHash, userID, companyID, expires)
	return err
}

func (a *Accounts) TakeInvite(ctx context.Context, tokenHash []byte, now time.Time) (userID, companyID string, err error) {
	// DELETE ... RETURNING makes consuming atomic: two requests cannot both succeed.
	err = a.pool.QueryRow(ctx, `DELETE FROM invites WHERE token_hash = $1 AND expires_at > $2
		RETURNING user_id::text, company_id::text`, tokenHash, now).Scan(&userID, &companyID)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", "", access.ErrInviteInvalid
	}
	return userID, companyID, err
}

func (a *Accounts) RolePermissions(ctx context.Context, companyID string) (map[access.Role][]access.Permission, error) {
	rows, err := a.pool.Query(ctx, `SELECT role, permissions FROM role_permissions WHERE company_id = $1`, companyID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	result := map[access.Role][]access.Permission{}
	for rows.Next() {
		var role access.Role
		var stored []string
		if err := rows.Scan(&role, &stored); err != nil {
			return nil, err
		}
		permissions := []access.Permission{}
		for _, p := range stored {
			permissions = append(permissions, access.Permission(p))
		}
		result[role] = permissions
	}
	return result, rows.Err()
}

func (a *Accounts) SetRolePermissions(ctx context.Context, companyID string, role access.Role, permissions []access.Permission) error {
	stored := []string{}
	for _, p := range permissions {
		stored = append(stored, string(p))
	}
	_, err := a.pool.Exec(ctx, `INSERT INTO role_permissions (company_id, role, permissions) VALUES ($1, $2, $3)
		ON CONFLICT (company_id, role) DO UPDATE SET permissions = excluded.permissions`, companyID, role, stored)
	return err
}

func (a *Accounts) Dashboard(ctx context.Context, companyID, userID string) ([]string, error) {
	var widgets []string
	err := a.pool.QueryRow(ctx, `SELECT widgets FROM dashboards WHERE company_id = $1 AND user_id = $2`, companyID, userID).
		Scan(&widgets)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err == nil && widgets == nil {
		widgets = []string{}
	}
	return widgets, err
}

func (a *Accounts) SetDashboard(ctx context.Context, companyID, userID string, widgets []string) error {
	_, err := a.pool.Exec(ctx, `INSERT INTO dashboards (company_id, user_id, widgets) VALUES ($1, $2, $3)
		ON CONFLICT (company_id, user_id) DO UPDATE SET widgets = excluded.widgets`, companyID, userID, widgets)
	return err
}
