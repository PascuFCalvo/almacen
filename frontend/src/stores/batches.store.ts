import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export interface Batch {
  id: string;
  product_id: string;
  batch_number: string;
  expiry_date: string | null;
  manufacturing_date: string | null;
  notes: string | null;
  created_at: string;
  total_quantity: number;
  products?: { name: string; sku: string } | null;
}

export interface ExpiryAlert {
  batch_id: string;
  batch_number: string;
  product_id: string;
  product_name: string;
  sku: string;
  expiry_date: string;
  days_remaining: number;
  total_quantity: number;
}

interface ExpiryResponse {
  total: number;
  expired: number;
  expiring_soon: number;
  days: number;
  alerts: ExpiryAlert[];
}

interface BatchesState {
  batches: Batch[];
  expiryData: ExpiryResponse | null;
  loading: boolean;
  error: string | null;
  fetchBatches: (product_id?: string) => Promise<void>;
  createBatch: (data: { product_id: string; batch_number: string; expiry_date?: string; manufacturing_date?: string; notes?: string }) => Promise<boolean>;
  updateBatch: (id: string, data: Record<string, unknown>) => Promise<boolean>;
  deleteBatch: (id: string) => Promise<boolean>;
  fetchExpiryAlerts: (days?: number) => Promise<void>;
  clearError: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useBatchesStore = create<BatchesState>((set) => ({
  batches: [],
  expiryData: null,
  loading: false,
  error: null,

  fetchBatches: async (product_id?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const params = product_id ? `?product_id=${product_id}` : "";
    const res = await fetch(`${API_URL}/batches${params}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar lotes" }); return; }
    set({ batches: await res.json(), loading: false });
  },

  createBatch: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/batches`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear lote" }); return false; }
    set({ loading: false });
    return true;
  },

  updateBatch: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/batches/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error }); return false; }
    set({ loading: false });
    return true;
  },

  deleteBatch: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/batches/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    set((s) => ({ batches: s.batches.filter((b) => b.id !== id) }));
    return true;
  },

  fetchExpiryAlerts: async (days = 30) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/batches/expiry-alerts?days=${days}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar alertas" }); return; }
    set({ expiryData: await res.json(), loading: false });
  },

  clearError: () => set({ error: null }),
}));
