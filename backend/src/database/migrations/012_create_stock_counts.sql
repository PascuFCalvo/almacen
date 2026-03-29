-- 012: Conteos de inventario (inventario ciclico)

CREATE TABLE stock_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id uuid REFERENCES warehouses(id) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  notes text,
  created_by uuid REFERENCES auth.users(id),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stock_counts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stock_counts_admin_full" ON stock_counts FOR ALL USING (is_admin());
CREATE POLICY "stock_counts_auth_read" ON stock_counts FOR SELECT TO authenticated USING (true);
CREATE POLICY "stock_counts_auth_insert" ON stock_counts FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "stock_counts_auth_update" ON stock_counts FOR UPDATE TO authenticated USING (true);

CREATE TABLE stock_count_lines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  count_id uuid REFERENCES stock_counts(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES products(id) NOT NULL,
  location_id uuid REFERENCES locations(id) NOT NULL,
  expected_quantity integer NOT NULL,
  actual_quantity integer,
  difference integer
);

ALTER TABLE stock_count_lines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "stock_count_lines_admin_full" ON stock_count_lines FOR ALL USING (is_admin());
CREATE POLICY "stock_count_lines_auth_read" ON stock_count_lines FOR SELECT TO authenticated USING (true);
CREATE POLICY "stock_count_lines_auth_insert" ON stock_count_lines FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "stock_count_lines_auth_update" ON stock_count_lines FOR UPDATE TO authenticated USING (true);
