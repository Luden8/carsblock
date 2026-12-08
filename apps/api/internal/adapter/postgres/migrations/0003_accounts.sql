CREATE TABLE companies (
    id         uuid        PRIMARY KEY,
    name       text        NOT NULL,
    active     boolean     NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL
);

CREATE TABLE users (
    id            uuid PRIMARY KEY,
    login         text NOT NULL UNIQUE,
    name          text NOT NULL,
    password_hash text NOT NULL DEFAULT ''
);

CREATE TABLE memberships (
    company_id uuid    NOT NULL REFERENCES companies (id),
    user_id    uuid    NOT NULL REFERENCES users (id),
    role       text    NOT NULL CHECK (role IN ('owner', 'logist', 'driver')),
    active     boolean NOT NULL DEFAULT true,
    PRIMARY KEY (company_id, user_id),
    -- One company per person for now. Dropping this needs a company chooser at login
    -- and a safer way to reset passwords.
    CONSTRAINT memberships_one_company UNIQUE (user_id)
);

CREATE TABLE sessions (
    token_hash bytea       PRIMARY KEY,
    user_id    uuid        NOT NULL REFERENCES users (id),
    company_id uuid        NOT NULL REFERENCES companies (id),
    expires_at timestamptz NOT NULL
);
CREATE INDEX sessions_user_idx ON sessions (user_id);

CREATE TABLE invites (
    token_hash bytea       PRIMARY KEY,
    user_id    uuid        NOT NULL UNIQUE REFERENCES users (id),
    company_id uuid        NOT NULL REFERENCES companies (id),
    expires_at timestamptz NOT NULL
);

ALTER TABLE orders
    ADD COLUMN driver_id   uuid,
    ADD COLUMN driver_name text NOT NULL DEFAULT '';
CREATE INDEX orders_tenant_driver_idx ON orders (tenant_id, driver_id) WHERE driver_id IS NOT NULL;
