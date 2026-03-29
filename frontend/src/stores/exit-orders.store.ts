import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type ExitOrderStatus = "pending" | "picking" | "completed" | "completed_with_issues" | "cancelled";

export const STATUS_LABELS: Record<ExitOrderStatus, string> = {
  pending: "Pendiente",
  picking: "En preparacion",
  completed: "Expedida",
  completed_with_issues: "Con incidencias",
  cancelled: "Cancelada",
};

export const STATUS_COLORS: Record<ExitOrderStatus, string> = {
  pending: "#d97706",
  picking: "#2563eb",
  completed: "#16a34a",
  completed_with_issues: "#dc2626",
  cancelled: "#6b7280",
};

export interface ExitOrderLine {
  id: string;
  order_id: string;
  product_id: string;
  warehouse_id: string;
  location_id: string;
  requested_quantity: number;
  picked_quantity: number | null;
  products?: { name: string; sku: string } | null;
  locations?: { code: string } | null;
}

export interface ExitOrder {
  id: string;
  customer_name: string;
  notes: string | null;
  status: ExitOrderStatus;
  expected_date: string | null;
  created_by: string;
  created_at: string;
  lines?: ExitOrderLine[];
}

interface ExitOrdersState {
  orders: ExitOrder[];
  selectedOrder: ExitOrder | null;
  loading: boolean;
  error: string | null;
  fetchOrders: (status?: string) => Promise<void>;
  fetchOrder: (id: string) => Promise<void>;
  createOrder: (data: { customer_name: string; notes?: string; expected_date?: string; lines: { product_id: string; warehouse_id: string; location_id: string; requested_quantity: number }[] }) => Promise<boolean>;
  updateOrder: (id: string, data: { customer_name?: string; notes?: string; expected_date?: string }) => Promise<boolean>;
  deleteOrder: (id: string) => Promise<boolean>;
  pickLine: (orderId: string, lineId: string, picked_quantity: number) => Promise<boolean>;
  completeOrder: (orderId: string) => Promise<boolean>;
  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useExitOrdersStore = create<ExitOrdersState>((set, get) => ({
  orders: [],
  selectedOrder: null,
  loading: false,
  error: null,

  fetchOrders: async (status?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const params = status ? `?status=${status}` : "";
    const res = await fetch(`${API_URL}/exit-orders${params}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar ordenes" }); return; }
    set({ orders: await res.json(), loading: false });
  },

  fetchOrder: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders/${id}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar orden" }); return; }
    set({ selectedOrder: await res.json(), loading: false });
  },

  createOrder: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear orden" }); return false; }
    set({ loading: false });
    return true;
  },

  updateOrder: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al actualizar" }); return false; }
    const updated = await res.json();
    set((s) => ({ loading: false, selectedOrder: updated, orders: s.orders.map((o) => o.id === id ? { ...o, ...updated } : o) }));
    return true;
  },

  deleteOrder: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error || "Error al eliminar" }); return false; }
    set((s) => ({ orders: s.orders.filter((o) => o.id !== id) }));
    return true;
  },

  pickLine: async (orderId, lineId, picked_quantity) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders/${orderId}/lines/${lineId}`, { method: "PATCH", headers, body: JSON.stringify({ picked_quantity }) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error || "Error al registrar picking" }); return false; }
    await get().fetchOrder(orderId);
    return true;
  },

  completeOrder: async (orderId) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/exit-orders/${orderId}/complete`, { method: "POST", headers });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al completar" }); return false; }
    const updated = await res.json();
    set((s) => ({ loading: false, selectedOrder: updated, orders: s.orders.map((o) => o.id === orderId ? { ...o, ...updated } : o) }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedOrder: null }),
}));
