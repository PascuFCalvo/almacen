-- 015: Numeros de serie

CREATE TABLE serial_numbers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE NOT NULL,
  serial text NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'in_stock',
  batch_id uuid REFERENCES batches(id) ON DELETE SET NULL,
  warehouse_id uuid REFERENCES warehouses(id) ON DELETE SET NULL,
  location_id uuid REFERENCES locations(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX idx_serial_numbers_product ON serial_numbers(product_id);
CREATE INDEX idx_serial_numbers_status ON serial_numbers(status);

ALTER TABLE serial_numbers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "serial_numbers_admin_full" ON serial_numbers FOR ALL USING (is_admin());
CREATE POLICY "serial_numbers_auth_read" ON serial_numbers FOR SELECT TO authenticated USING (true);
CREATE POLICY "serial_numbers_auth_insert" ON serial_numbers FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "serial_numbers_auth_update" ON serial_numbers FOR UPDATE TO authenticated USING (true);
CREATE POLICY "serial_numbers_auth_delete" ON serial_numbers FOR DELETE TO authenticated USING (true);
