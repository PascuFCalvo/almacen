-- 014: Lotes y caducidades

CREATE TABLE batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE NOT NULL,
  batch_number text NOT NULL,
  expiry_date date,
  manufacturing_date date,
  notes text,
  created_at timestamptz DEFAULT now()
);

CREATE UNIQUE INDEX idx_batches_product_number ON batches(product_id, batch_number);
CREATE INDEX idx_batches_expiry ON batches(expiry_date);

ALTER TABLE batches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "batches_admin_full" ON batches FOR ALL USING (is_admin());
CREATE POLICY "batches_auth_read" ON batches FOR SELECT TO authenticated USING (true);
CREATE POLICY "batches_auth_insert" ON batches FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "batches_auth_update" ON batches FOR UPDATE TO authenticated USING (true);
CREATE POLICY "batches_auth_delete" ON batches FOR DELETE TO authenticated USING (true);

-- Añadir batch_id a inventory (opcional, una entrada de inventario puede pertenecer a un lote)
ALTER TABLE inventory ADD COLUMN batch_id uuid REFERENCES batches(id) ON DELETE SET NULL;

-- Quitar constraint unique anterior y crear uno nuevo que incluya batch
DROP INDEX IF EXISTS idx_inventory_product_location;
CREATE UNIQUE INDEX idx_inventory_product_location_batch ON inventory(product_id, location_id, COALESCE(batch_id, '00000000-0000-0000-0000-000000000000'));
