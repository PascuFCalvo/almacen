export type ExitOrderStatus =
  | "pending"
  | "picking"
  | "completed"
  | "completed_with_issues"
  | "cancelled";

export interface ExitOrder {
  id: string;
  customer_name: string;
  notes: string | null;
  status: ExitOrderStatus;
  expected_date: string | null;
  created_by: string;
  created_at: string;
}

export interface ExitOrderLine {
  id: string;
  order_id: string;
  product_id: string;
  warehouse_id: string;
  location_id: string;
  requested_quantity: number;
  picked_quantity: number | null;
  // joined
  products?: { name: string; sku: string } | null;
  locations?: { code: string } | null;
}

export const EXIT_ORDER_STATUS_LABELS: Record<ExitOrderStatus, string> = {
  pending: "Pendiente",
  picking: "En preparacion",
  completed: "Expedida",
  completed_with_issues: "Expedida con incidencias",
  cancelled: "Cancelada",
};
