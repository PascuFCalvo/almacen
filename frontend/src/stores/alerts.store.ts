import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type AlertType = "below_min" | "above_max";

export const ALERT_LABELS: Record<AlertType, string> = {
  below_min: "Bajo minimo",
  above_max: "Sobre maximo",
};

export const ALERT_COLORS: Record<AlertType, string> = {
  below_min: "#dc2626",
  above_max: "#d97706",
};

export interface StockAlert {
  product_id: string;
  sku: string;
  name: string;
  type: AlertType;
  total_stock: number;
  min_stock: number;
  max_stock: number;
  difference: number;
  category_name: string | null;
}

interface AlertsResponse {
  total: number;
  below_min: number;
  above_max: number;
  alerts: StockAlert[];
}

interface AlertsState {
  data: AlertsResponse | null;
  loading: boolean;
  error: string | null;
  fetchAlerts: (type?: string) => Promise<void>;
  clearError: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useAlertsStore = create<AlertsState>((set) => ({
  data: null,
  loading: false,
  error: null,

  fetchAlerts: async (type?) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const params = type ? `?type=${type}` : "";
    const res = await fetch(`${API_URL}/alerts${params}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar alertas" }); return; }
    set({ data: await res.json(), loading: false });
  },

  clearError: () => set({ error: null }),
}));
