-- Tipos de movimiento:
-- product_created    -> Se creo un producto
-- product_updated    -> Se edito un producto
-- product_deleted    -> Se elimino un producto
-- stock_assigned     -> Se asigno producto a ubicacion
-- stock_removed      -> Se quito producto de ubicacion
-- stock_adjusted     -> Se ajusto cantidad (correccion, merma, rotura)
-- stock_entry        -> Entrada de mercancia (proveedor)
-- stock_exit         -> Salida de mercancia (expedicion/cliente)
-- stock_moved        -> Se movio producto entre ubicaciones/almacenes

CREATE TABLE movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type VARCHAR(30) NOT NULL CHECK (type IN (
    'product_created', 'product_updated', 'product_deleted',
    'stock_assigned', 'stock_removed', 'stock_adjusted',
    'stock_entry', 'stock_exit', 'stock_moved'
  )),
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  warehouse_id UUID REFERENCES warehouses(id) ON DELETE SET NULL,
  location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  -- Para movimientos entre ubicaciones
  to_warehouse_id UUID REFERENCES warehouses(id) ON DELETE SET NULL,
  to_location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
  quantity INTEGER,
  previous_quantity INTEGER,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  notes TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_movements_product ON movements(product_id);
CREATE INDEX idx_movements_warehouse ON movements(warehouse_id);
CREATE INDEX idx_movements_type ON movements(type);
CREATE INDEX idx_movements_user ON movements(user_id);
CREATE INDEX idx_movements_created ON movements(created_at DESC);

-- RLS
ALTER TABLE movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read movements" ON movements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage movements" ON movements FOR ALL USING (public.is_admin());
