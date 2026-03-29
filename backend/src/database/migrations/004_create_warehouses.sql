-- Tabla de almacenes
CREATE TABLE warehouses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  layout VARCHAR(20) NOT NULL CHECK (layout IN ('aisles', 'zones', 'grid', 'blocks')),
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de ubicaciones
CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  code VARCHAR(50) NOT NULL,
  label VARCHAR(200) NOT NULL,
  occupied BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indices
CREATE INDEX idx_locations_warehouse ON locations(warehouse_id);
CREATE UNIQUE INDEX idx_locations_code_warehouse ON locations(warehouse_id, code);
CREATE INDEX idx_locations_occupied ON locations(warehouse_id, occupied);

-- Trigger updated_at para warehouses
CREATE TRIGGER on_warehouses_updated
  BEFORE UPDATE ON warehouses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- RLS
ALTER TABLE warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

-- Politicas: usuarios autenticados pueden leer
CREATE POLICY "Authenticated users can read warehouses"
  ON warehouses FOR SELECT
  USING (auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can read locations"
  ON locations FOR SELECT
  USING (auth.role() = 'authenticated');

-- Politicas: admins pueden gestionar
CREATE POLICY "Admins can manage warehouses"
  ON warehouses FOR ALL
  USING (public.is_admin());

CREATE POLICY "Admins can manage locations"
  ON locations FOR ALL
  USING (public.is_admin());
