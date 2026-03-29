export type EntryOrderStatus =
| "pending"
| "receiving"
| "completed"
| "completed_with_issues"
| "cancelled";

export interface EntryOrder {
id: string;
supplier_name: string;
notes: string | null;
status: EntryOrderStatus;
expected_date: string | null;
created_by: string;
created_at: string;
}

export interface EntryOrderLine {
id: string;
order_id: string;
product_id: string;
expected_quantity: number;
received_quantity: number | null;
  // joined
products?: { name: string; sku: string } | null;
}

export const ENTRY_ORDER_STATUS_LABELS: Record<EntryOrderStatus, string> = {
pending: "Pendiente",
receiving: "En recepcion",
completed: "Completada",
completed_with_issues: "Completada con incidencias",
cancelled: "Cancelada",
};
