import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type StockCountStatus = "pending" | "in_progress" | "completed" | "applied";

export const STATUS_LABELS: Record<StockCountStatus, string> = {
  pending: "Pendiente",
  in_progress: "En progreso",
  completed: "Completado",
  applied: "Ajustes aplicados",
};

export const STATUS_COLORS: Record<StockCountStatus, string> = {
  pending: "#d97706",
  in_progress: "#2563eb",
  completed: "#16a34a",
  applied: "#7c3aed",
};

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

export interface StockCount {
  id: string;
  warehouse_id: string;
  status: StockCountStatus;
  notes: string | null;
  created_by: string;
  completed_at: string | null;
  created_at: string;
  warehouses?: { name: string } | null;
  lines?: StockCountLine[];
}

interface StockCountsState {
  counts: StockCount[];
  selectedCount: StockCount | null;
  loading: boolean;
  error: string | null;
  fetchCounts: (params?: { status?: string; warehouse_id?: string }) => Promise<void>;
  fetchCount: (id: string) => Promise<void>;
  createCount: (warehouse_id: string, notes?: string) => Promise<boolean>;
  countLine: (countId: string, lineId: string, actual_quantity: number) => Promise<boolean>;
  completeCount: (id: string) => Promise<boolean>;
  applyAdjustments: (id: string) => Promise<boolean>;
  deleteCount: (id: string) => Promise<boolean>;
  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useStockCountsStore = create<StockCountsState>((set, get) => ({
  counts: [],
  selectedCount: null,
  loading: false,
  error: null,

  fetchCounts: async (params?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.warehouse_id) query.set("warehouse_id", params.warehouse_id);
    const res = await fetch(`${API_URL}/stock-counts?${query}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar conteos" }); return; }
    set({ counts: await res.json(), loading: false });
  },

  fetchCount: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts/${id}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar conteo" }); return; }
    set({ selectedCount: await res.json(), loading: false });
  },

  createCount: async (warehouse_id, notes?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts`, { method: "POST", headers, body: JSON.stringify({ warehouse_id, ...(notes && { notes }) }) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear conteo" }); return false; }
    set({ loading: false });
    return true;
  },

  countLine: async (countId, lineId, actual_quantity) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts/${countId}/lines/${lineId}`, { method: "PATCH", headers, body: JSON.stringify({ actual_quantity }) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    await get().fetchCount(countId);
    return true;
  },

  completeCount: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts/${id}/complete`, { method: "POST", headers });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error }); return false; }
    await get().fetchCount(id);
    set({ loading: false });
    return true;
  },

  applyAdjustments: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts/${id}/apply`, { method: "POST", headers });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error }); return false; }
    await get().fetchCount(id);
    set({ loading: false });
    return true;
  },

  deleteCount: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/stock-counts/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    set((s) => ({ counts: s.counts.filter((c) => c.id !== id) }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedCount: null }),
}));
