-- 011: Añadir max_stock a productos

ALTER TABLE products ADD COLUMN max_stock integer NOT NULL DEFAULT 0;
