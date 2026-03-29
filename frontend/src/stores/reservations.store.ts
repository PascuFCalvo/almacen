import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type ReservationStatus = "active" | "released" | "converted";

export const STATUS_LABELS: Record<ReservationStatus, string> = {
  active: "Activa",
  released: "Liberada",
  converted: "Convertida",
};

export const STATUS_COLORS: Record<ReservationStatus, string> = {
  active: "#2563eb",
  released: "#6b7280",
  converted: "#16a34a",
};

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

export interface ProductAvailability {
  total_stock: number;
  reserved_stock: number;
  available_stock: number;
}

interface ReservationsState {
  reservations: StockReservation[];
  loading: boolean;
  error: string | null;
  fetchReservations: (params?: { status?: string; product_id?: string }) => Promise<void>;
  getProductAvailability: (productId: string) => Promise<ProductAvailability | null>;
  createReservation: (data: { product_id: string; quantity: number; reason: string }) => Promise<boolean>;
  releaseReservation: (id: string) => Promise<boolean>;
  convertReservation: (id: string) => Promise<boolean>;
  deleteReservation: (id: string) => Promise<boolean>;
  clearError: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useReservationsStore = create<ReservationsState>((set, get) => ({
  reservations: [],
  loading: false,
  error: null,

  fetchReservations: async (params?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.product_id) query.set("product_id", params.product_id);
    const res = await fetch(`${API_URL}/reservations?${query}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar reservas" }); return; }
    set({ reservations: await res.json(), loading: false });
  },

  getProductAvailability: async (productId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/reservations/product/${productId}`, { headers });
    if (!res.ok) return null;
    return res.json();
  },

  createReservation: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/reservations`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear reserva" }); return false; }
    set({ loading: false });
    await get().fetchReservations();
    return true;
  },

  releaseReservation: async (id) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/reservations/${id}/release`, { method: "POST", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    await get().fetchReservations();
    return true;
  },

  convertReservation: async (id) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/reservations/${id}/convert`, { method: "POST", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    await get().fetchReservations();
    return true;
  },

  deleteReservation: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/reservations/${id}`, { method: "DELETE", headers });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    set((s) => ({ reservations: s.reservations.filter((r) => r.id !== id) }));
    return true;
  },

  clearError: () => set({ error: null }),
}));
