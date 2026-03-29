import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type EntryOrderStatus = "pending" | "receiving" | "completed" | "completed_with_issues" | "cancelled";

export const STATUS_LABELS: Record<EntryOrderStatus, string> = {
  pending: "Pendiente",
  receiving: "En recepcion",
  completed: "Completada",
  completed_with_issues: "Con incidencias",
  cancelled: "Cancelada",
};

export const STATUS_COLORS: Record<EntryOrderStatus, string> = {
  pending: "#d97706",
  receiving: "#2563eb",
  completed: "#16a34a",
  completed_with_issues: "#dc2626",
  cancelled: "#6b7280",
};

export interface EntryOrderLine {
  id: string;
  order_id: string;
  product_id: string;
  expected_quantity: number;
  received_quantity: number | null;
  products?: { name: string; sku: string } | null;
}

export interface EntryOrder {
  id: string;
  supplier_name: string;
  notes: string | null;
  status: EntryOrderStatus;
  expected_date: string | null;
  created_by: string;
  created_at: string;
  lines?: EntryOrderLine[];
}

interface EntryOrdersState {
  orders: EntryOrder[];
  selectedOrder: EntryOrder | null;
  loading: boolean;
  error: string | null;
  fetchOrders: (status?: string) => Promise<void>;
  fetchOrder: (id: string) => Promise<void>;
  createOrder: (data: { supplier_name: string; notes?: string; expected_date?: string; lines: { product_id: string; expected_quantity: number }[] }) => Promise<boolean>;
  updateOrder: (id: string, data: { supplier_name?: string; notes?: string; expected_date?: string }) => Promise<boolean>;
  deleteOrder: (id: string) => Promise<boolean>;
  receiveLine: (orderId: string, lineId: string, received_quantity: number) => Promise<boolean>;
  completeOrder: (orderId: string, warehouse_id: string, location_id: string) => Promise<boolean>;
  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useEntryOrdersStore = create<EntryOrdersState>((set, get) => ({
  orders: [],
  selectedOrder: null,
  loading: false,
  error: null,

  fetchOrders: async (status?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const params = status ? `?status=${status}` : "";
    const res = await fetch(`${API_URL}/entry-orders${params}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar ordenes" }); return; }
    set({ orders: await res.json(), loading: false });
  },

  fetchOrder: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders/${id}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar orden" }); return; }
    set({ selectedOrder: await res.json(), loading: false });
  },

  createOrder: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear orden" }); return false; }
    set({ loading: false });
    return true;
  },

  updateOrder: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al actualizar" }); return false; }
    const updated = await res.json();
    set((s) => ({ loading: false, selectedOrder: updated, orders: s.orders.map((o) => o.id === id ? { ...o, ...updated } : o) }));
    return true;
  },

  deleteOrder: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error || "Error al eliminar" }); return false; }
    set((s) => ({ orders: s.orders.filter((o) => o.id !== id) }));
    return true;
  },

  receiveLine: async (orderId, lineId, received_quantity) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders/${orderId}/lines/${lineId}`, { method: "PATCH", headers, body: JSON.stringify({ received_quantity }) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error || "Error al registrar recepcion" }); return false; }
    // Refrescar la orden
    await get().fetchOrder(orderId);
    return true;
  },

  completeOrder: async (orderId, warehouse_id, location_id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/entry-orders/${orderId}/complete`, { method: "POST", headers, body: JSON.stringify({ warehouse_id, location_id }) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al completar" }); return false; }
    const updated = await res.json();
    set((s) => ({ loading: false, selectedOrder: updated, orders: s.orders.map((o) => o.id === orderId ? { ...o, ...updated } : o) }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedOrder: null }),
}));
