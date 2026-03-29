import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type MovementType =
  | "product_created" | "product_updated" | "product_deleted"
  | "stock_assigned" | "stock_removed" | "stock_adjusted"
  | "stock_entry" | "stock_exit" | "stock_moved";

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

export const MOVEMENT_COLORS: Record<MovementType, string> = {
  product_created: "#16a34a",
  product_updated: "#2563eb",
  product_deleted: "#dc2626",
  stock_assigned: "#16a34a",
  stock_removed: "#dc2626",
  stock_adjusted: "#d97706",
  stock_entry: "#16a34a",
  stock_exit: "#dc2626",
  stock_moved: "#7c3aed",
};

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
  user_full_name?: string | null;
  notes: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  products?: { name: string; sku: string } | null;
  warehouses?: { name: string } | null;
  locations?: { code: string } | null;
  profiles?: { full_name: string } | null;
}

interface MovementsState {
  movements: Movement[];
  loading: boolean;
  error: string | null;
  fetchMovements: (filters?: { product_id?: string; warehouse_id?: string; type?: string; limit?: number }) => Promise<void>;
  stockEntry: (data: { product_id: string; warehouse_id: string; location_id: string; quantity: number; notes?: string }) => Promise<boolean>;
  stockExit: (data: { product_id: string; warehouse_id: string; location_id: string; quantity: number; notes?: string }) => Promise<boolean>;
  moveStock: (data: { product_id: string; from_warehouse_id: string; from_location_id: string; to_warehouse_id: string; to_location_id: string; quantity: number; notes?: string }) => Promise<boolean>;
  clearError: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useMovementsStore = create<MovementsState>((set) => ({
  movements: [],
  loading: false,
  error: null,

  fetchMovements: async (filters) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const params = new URLSearchParams();
    if (filters?.product_id) params.set("product_id", filters.product_id);
    if (filters?.warehouse_id) params.set("warehouse_id", filters.warehouse_id);
    if (filters?.type) params.set("type", filters.type);
    if (filters?.limit) params.set("limit", String(filters.limit));
    const res = await fetch(`${API_URL}/movements?${params}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar movimientos" }); return; }
    set({ movements: await res.json(), loading: false });
  },

  stockEntry: async (data) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/movements/entry`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    return true;
  },

  stockExit: async (data) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/movements/exit`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    return true;
  },

  moveStock: async (data) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/movements/move`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    return true;
  },

  clearError: () => set({ error: null }),
}));
