-- Vista que une movements con profiles para obtener el nombre del usuario
CREATE OR REPLACE VIEW movements_with_user AS
SELECT
  m.*,
  p.full_name as user_full_name
FROM movements m
LEFT JOIN profiles p ON m.user_id = p.id;

-- RLS en la vista no se aplica directamente, se hereda de la tabla base
-- Pero necesitamos dar acceso
GRANT SELECT ON movements_with_user TO authenticated;
