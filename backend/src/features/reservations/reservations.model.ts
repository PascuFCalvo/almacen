export type ReservationStatus = "active" | "released" | "converted";

export interface StockReservation {
  id: string;
  product_id: string;
  quantity: number;
  reason: string;
  status: ReservationStatus;
  created_by: string;
  released_at: string | null;
  created_at: string;
  products?: { name: string; sku: string } | null;
}

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  active: "Activa",
  released: "Liberada",
  converted: "Convertida en salida",
};
