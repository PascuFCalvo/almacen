import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type SerialStatus = "in_stock" | "reserved" | "shipped" | "returned" | "defective";

export const STATUS_LABELS: Record<SerialStatus, string> = {
  in_stock: "En stock",
  reserved: "Reservado",
  shipped: "Expedido",
  returned: "Devuelto",
  defective: "Defectuoso",
};

export const STATUS_COLORS: Record<SerialStatus, string> = {
  in_stock: "#16a34a",
  reserved: "#2563eb",
  shipped: "#7c3aed",
  returned: "#d97706",
  defective: "#dc2626",
};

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
  products?: { name: string; sku: string } | null;
  warehouses?: { name: string } | null;
  locations?: { code: string } | null;
  batches?: { batch_number: string } | null;
  movements?: any[];
}

interface SerialNumbersState {
  serials: SerialNumber[];
  selectedSerial: SerialNumber | null;
  loading: boolean;
  error: string | null;
  fetchSerials: (params?: { product_id?: string; status?: string; search?: string }) => Promise<void>;
  lookupSerial: (serial: string) => Promise<void>;
  createSerials: (data: { product_id: string; serials: string[]; warehouse_id?: string; location_id?: string; batch_id?: string }) => Promise<boolean>;
  updateStatus: (id: string, data: { status: string; warehouse_id?: string; location_id?: string; notes?: string }) => Promise<boolean>;
  deleteSerial: (id: string) => Promise<boolean>;
  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useSerialNumbersStore = create<SerialNumbersState>((set) => ({
  serials: [],
  selectedSerial: null,
  loading: false,
  error: null,

  fetchSerials: async (params?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const query = new URLSearchParams();
    if (params?.product_id) query.set("product_id", params.product_id);
    if (params?.status) query.set("status", params.status);
    if (params?.search) query.set("search", params.search);
    const res = await fetch(`${API_URL}/serial-numbers?${query}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar" }); return; }
    set({ serials: await res.json(), loading: false });
  },

  lookupSerial: async (serial) => {
    set({ loading: true, error: null, selectedSerial: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/serial-numbers/lookup/${encodeURIComponent(serial)}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Numero de serie no encontrado" }); return; }
    set({ selectedSerial: await res.json(), loading: false });
  },

  createSerials: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/serial-numbers`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al registrar" }); return false; }
    set({ loading: false });
    return true;
  },

  updateStatus: async (id, data) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/serial-numbers/${id}`, { method: "PATCH", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    return true;
  },

  deleteSerial: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/serial-numbers/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    set((s) => ({ serials: s.serials.filter((sn) => sn.id !== id) }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedSerial: null }),
}));
