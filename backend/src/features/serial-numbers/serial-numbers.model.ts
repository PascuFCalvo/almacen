export type SerialStatus = "in_stock" | "reserved" | "shipped" | "returned" | "defective";

export interface SerialNumber {
  id: string;
  product_id: string;
  serial: string;
  status: SerialStatus;
  batch_id: string | null;
  warehouse_id: string | null;
  location_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  products?: { name: string; sku: string } | null;
  warehouses?: { name: string } | null;
  locations?: { code: string } | null;
  batches?: { batch_number: string } | null;
}

export const SERIAL_STATUS_LABELS: Record<SerialStatus, string> = {
  in_stock: "En stock",
  reserved: "Reservado",
  shipped: "Expedido",
  returned: "Devuelto",
  defective: "Defectuoso",
};
