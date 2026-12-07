CREATE TABLE order_counters (
    tenant_id uuid PRIMARY KEY,
    last      bigint NOT NULL
);

CREATE TABLE orders (
    tenant_id    uuid        NOT NULL,
    id           uuid        NOT NULL,
    number       bigint      NOT NULL,
    client_name  text        NOT NULL,
    vehicle      text        NOT NULL,
    vin          text        NOT NULL DEFAULT '',
    origin       text        NOT NULL,
    destination  text        NOT NULL,
    amount_minor bigint      NOT NULL CHECK (amount_minor > 0),
    currency     char(3)     NOT NULL,
    status       text        NOT NULL CHECK (status IN ('new', 'assigned', 'in_transit', 'delivered', 'cancelled')),
    created_at   timestamptz NOT NULL,
    PRIMARY KEY (tenant_id, id),
    UNIQUE (tenant_id, number)
);

CREATE INDEX orders_tenant_created_idx ON orders (tenant_id, created_at DESC, number DESC);
