-- Одно направление может иметь несколько вариантов маршрута.
ALTER TABLE tariffs ADD COLUMN name text NOT NULL DEFAULT '';
ALTER TABLE tariffs DROP CONSTRAINT tariffs_pkey;
ALTER TABLE tariffs ADD PRIMARY KEY (tenant_id, from_country, to_country, name);
