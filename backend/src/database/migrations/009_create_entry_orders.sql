-- 009: Ordenes de entrada (recepciones)

-- Tabla principal de ordenes
CREATE TABLE entry_orders (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
supplier_name text NOT NULL,
notes text,
status text NOT NULL DEFAULT 'pending',
expected_date date,
created_by uuid REFERENCES auth.users(id),
created_at timestamptz DEFAULT now()
);

ALTER TABLE entry_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entry_orders_admin_full"
ON entry_orders FOR ALL
USING (is_admin());

CREATE POLICY "entry_orders_auth_read"
ON entry_orders FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "entry_orders_auth_insert"
ON entry_orders FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "entry_orders_auth_update"
ON entry_orders FOR UPDATE
TO authenticated
USING (true);

-- Lineas de cada orden
CREATE TABLE entry_order_lines (
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
order_id uuid REFERENCES entry_orders(id) ON DELETE CASCADE NOT NULL,
product_id uuid REFERENCES products(id) NOT NULL,
expected_quantity integer NOT NULL CHECK (expected_quantity > 0),
received_quantity integer CHECK (received_quantity >= 0)
);

ALTER TABLE entry_order_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "entry_order_lines_admin_full"
ON entry_order_lines FOR ALL
USING (is_admin());

CREATE POLICY "entry_order_lines_auth_read"
ON entry_order_lines FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "entry_order_lines_auth_insert"
ON entry_order_lines FOR INSERT
TO authenticated
WITH CHECK (true);

CREATE POLICY "entry_order_lines_auth_update"
ON entry_order_lines FOR UPDATE
TO authenticated
USING (true);
