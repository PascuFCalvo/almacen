-- 013: Reservas de stock

CREATE TABLE stock_reservations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  created_by uuid REFERENCES auth.users(id),
  released_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE stock_reservations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "reservations_admin_full" ON stock_reservations FOR ALL USING (is_admin());
CREATE POLICY "reservations_auth_read" ON stock_reservations FOR SELECT TO authenticated USING (true);
CREATE POLICY "reservations_auth_insert" ON stock_reservations FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "reservations_auth_update" ON stock_reservations FOR UPDATE TO authenticated USING (true);
CREATE POLICY "reservations_auth_delete" ON stock_reservations FOR DELETE TO authenticated USING (true);
