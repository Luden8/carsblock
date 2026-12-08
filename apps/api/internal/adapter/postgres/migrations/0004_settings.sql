CREATE TABLE role_permissions (
    company_id  uuid   NOT NULL REFERENCES companies (id),
    role        text   NOT NULL CHECK (role IN ('logist', 'driver')),
    permissions text[] NOT NULL,
    PRIMARY KEY (company_id, role)
);

CREATE TABLE dashboards (
    company_id uuid   NOT NULL,
    user_id    uuid   NOT NULL,
    widgets    text[] NOT NULL,
    PRIMARY KEY (company_id, user_id),
    FOREIGN KEY (company_id, user_id) REFERENCES memberships (company_id, user_id)
);
