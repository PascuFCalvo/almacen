export type MovementType =
  | "product_created"
  | "product_updated"
  | "product_deleted"
  | "stock_assigned"
  | "stock_removed"
  | "stock_adjusted"
  | "stock_entry"
  | "stock_exit"
  | "stock_moved";

export interface Movement {
  id: string;
  type: MovementType;
  product_id: string | null;
  warehouse_id: string | null;
  location_id: string | null;
  to_warehouse_id: string | null;
  to_location_id: string | null;
  quantity: number | null;
  previous_quantity: number | null;
  user_id: string | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  // joined
  products?: { name: string; sku: string } | null;
  warehouses?: { name: string } | null;
  locations?: { code: string } | null;
  profiles?: { full_name: string } | null;
}

export const MOVEMENT_LABELS: Record<MovementType, string> = {
  product_created: "Producto creado",
  product_updated: "Producto editado",
  product_deleted: "Producto eliminado",
  stock_assigned: "Asignado a ubicacion",
  stock_removed: "Quitado de ubicacion",
  stock_adjusted: "Ajuste de cantidad",
  stock_entry: "Entrada de stock",
  stock_exit: "Salida de stock",
  stock_moved: "Movimiento entre ubicaciones",
};
