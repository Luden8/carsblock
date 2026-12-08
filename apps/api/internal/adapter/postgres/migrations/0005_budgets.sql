CREATE TABLE budgets (
    tenant_id uuid  NOT NULL,
    order_id  uuid  NOT NULL,
    plan      jsonb NOT NULL,
    PRIMARY KEY (tenant_id, order_id)
);

CREATE TABLE tariffs (
    tenant_id    uuid    NOT NULL,
    from_country char(2) NOT NULL,
    to_country   char(2) NOT NULL,
    lines        jsonb   NOT NULL,
    PRIMARY KEY (tenant_id, from_country, to_country)
);

CREATE TABLE exchange_rates (
    tenant_id uuid  PRIMARY KEY,
    rates     jsonb NOT NULL
);
