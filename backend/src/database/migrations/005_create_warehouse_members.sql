-- Tabla de asignacion de usuarios a almacenes
CREATE TABLE warehouse_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL DEFAULT 'operario' CHECK (role IN ('manager', 'operario')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Un usuario solo puede estar una vez en cada almacen
CREATE UNIQUE INDEX idx_warehouse_members_unique ON warehouse_members(warehouse_id, user_id);
CREATE INDEX idx_warehouse_members_user ON warehouse_members(user_id);

-- RLS
ALTER TABLE warehouse_members ENABLE ROW LEVEL SECURITY;

-- Usuarios pueden ver sus propias asignaciones
CREATE POLICY "Users can view own memberships"
  ON warehouse_members FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- Admins pueden gestionar
CREATE POLICY "Admins can manage members"
  ON warehouse_members FOR ALL
  USING (public.is_admin());
