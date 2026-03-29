-- 010: Ordenes de salida (expediciones)

-- Tabla principal de ordenes de salida
CREATE TABLE exit_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL,
  notes text,
  status text NOT NULL DEFAULT 'pending',
  expected_date date,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE exit_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exit_orders_admin_full"
  ON exit_orders FOR ALL
  USING (is_admin());

CREATE POLICY "exit_orders_auth_read"
  ON exit_orders FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "exit_orders_auth_insert"
  ON exit_orders FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "exit_orders_auth_update"
  ON exit_orders FOR UPDATE
  TO authenticated
  USING (true);

-- Lineas de cada orden de salida
CREATE TABLE exit_order_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES exit_orders(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES products(id) NOT NULL,
  warehouse_id uuid REFERENCES warehouses(id) NOT NULL,
  location_id uuid REFERENCES locations(id) NOT NULL,
  requested_quantity integer NOT NULL CHECK (requested_quantity > 0),
  picked_quantity integer CHECK (picked_quantity >= 0)
);

ALTER TABLE exit_order_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exit_order_lines_admin_full"
  ON exit_order_lines FOR ALL
  USING (is_admin());

CREATE POLICY "exit_order_lines_auth_read"
  ON exit_order_lines FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "exit_order_lines_auth_insert"
  ON exit_order_lines FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "exit_order_lines_auth_update"
  ON exit_order_lines FOR UPDATE
  TO authenticated
  USING (true);
