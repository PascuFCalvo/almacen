export type StockCountStatus = "pending" | "in_progress" | "completed" | "applied";

export interface StockCount {
  id: string;
  warehouse_id: string;
  status: StockCountStatus;
  notes: string | null;
  created_by: string;
  completed_at: string | null;
  created_at: string;
  warehouses?: { name: string } | null;
}

export interface StockCountLine {
  id: string;
  count_id: string;
  product_id: string;
  location_id: string;
  expected_quantity: number;
  actual_quantity: number | null;
  difference: number | null;
  products?: { name: string; sku: string } | null;
  locations?: { code: string } | null;
}

export const STOCK_COUNT_STATUS_LABELS: Record<StockCountStatus, string> = {
  pending: "Pendiente",
  in_progress: "En progreso",
  completed: "Completado",
  applied: "Ajustes aplicados",
};
