ALTER TABLE orders
    ADD COLUMN origin_place_id      text NOT NULL DEFAULT '',
    ADD COLUMN destination_place_id text NOT NULL DEFAULT '';
