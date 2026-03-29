-- Tabla de categorias
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de productos
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku VARCHAR(50) NOT NULL UNIQUE,
  barcode VARCHAR(50),
  name VARCHAR(200) NOT NULL,
  description TEXT,
  category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
  supplier VARCHAR(200),
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  unit VARCHAR(20) NOT NULL DEFAULT 'unidad' CHECK (unit IN ('unidad', 'kg', 'litro', 'metro', 'caja', 'palet')),
  weight DECIMAL(10,3),
  dimensions VARCHAR(50),
  min_stock INTEGER NOT NULL DEFAULT 0,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Tabla de inventario (producto en ubicacion con cantidad)
CREATE TABLE inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un producto solo puede estar una vez en cada ubicacion
CREATE UNIQUE INDEX idx_inventory_product_location ON inventory(product_id, location_id);
CREATE INDEX idx_inventory_product ON inventory(product_id);
CREATE INDEX idx_inventory_location ON inventory(location_id);
CREATE INDEX idx_inventory_warehouse ON inventory(warehouse_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_sku ON products(sku);

-- Triggers updated_at
CREATE TRIGGER on_products_updated
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER on_inventory_updated
  BEFORE UPDATE ON inventory
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Actualizar occupied en locations cuando cambia el inventario
CREATE OR REPLACE FUNCTION public.update_location_occupied()
RETURNS TRIGGER AS $$
BEGIN
  -- Marcar ocupada si tiene inventario
  IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
    UPDATE locations SET occupied = true WHERE id = NEW.location_id;
  END IF;
  -- Si se elimina o cantidad llega a 0, verificar si queda algo
  IF TG_OP = 'DELETE' THEN
    UPDATE locations SET occupied = EXISTS(
      SELECT 1 FROM inventory WHERE location_id = OLD.location_id AND quantity > 0
    ) WHERE id = OLD.location_id;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.quantity = 0 THEN
    UPDATE locations SET occupied = EXISTS(
      SELECT 1 FROM inventory WHERE location_id = NEW.location_id AND quantity > 0 AND id != NEW.id
    ) WHERE id = NEW.location_id;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_inventory_change
  AFTER INSERT OR UPDATE OR DELETE ON inventory
  FOR EACH ROW EXECUTE FUNCTION public.update_location_occupied();

-- RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read categories" ON categories FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage categories" ON categories FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated can read products" ON products FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage products" ON products FOR ALL USING (public.is_admin());

CREATE POLICY "Authenticated can read inventory" ON inventory FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "Admins can manage inventory" ON inventory FOR ALL USING (public.is_admin());
