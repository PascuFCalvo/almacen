import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type WarehouseLayout = "aisles" | "zones" | "grid" | "blocks";
export type MemberRole = "manager" | "operario";

export interface Warehouse {
  id: string;
  name: string;
  layout: WarehouseLayout;
  config: Record<string, unknown>;
  created_at: string;
}

export interface Location {
  id: string;
  warehouse_id: string;
  code: string;
  label: string;
  occupied: boolean;
}

export interface WarehouseMember {
  id: string;
  warehouse_id: string;
  user_id: string;
  role: MemberRole;
  assigned_at: string;
  profiles?: {
    full_name: string;
    email: string;
    role: string;
  };
}

interface WarehousesState {
  warehouses: Warehouse[];
  selectedWarehouse: Warehouse | null;
  locations: Location[];
  members: WarehouseMember[];
  loading: boolean;
  error: string | null;

  fetchWarehouses: () => Promise<void>;
  fetchWarehouse: (id: string) => Promise<void>;
  createWarehouse: (data: { name: string; layout: WarehouseLayout; config: Record<string, unknown> }) => Promise<boolean>;
  updateWarehouse: (id: string, data: { name: string }) => Promise<boolean>;
  deleteWarehouse: (id: string) => Promise<boolean>;
  reconfigureWarehouse: (id: string, layout: WarehouseLayout, config: Record<string, unknown>) => Promise<{ success: boolean; lost_codes?: string[] }>;

  fetchLocations: (warehouseId: string) => Promise<void>;

  fetchMembers: (warehouseId: string) => Promise<void>;
  addMember: (warehouseId: string, userId: string, role?: MemberRole) => Promise<boolean>;
  updateMemberRole: (warehouseId: string, userId: string, role: MemberRole) => Promise<boolean>;
  removeMember: (warehouseId: string, userId: string) => Promise<boolean>;

  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${data.session?.access_token}`,
  };
}

export const useWarehousesStore = create<WarehousesState>((set, get) => ({
  warehouses: [],
  selectedWarehouse: null,
  locations: [],
  members: [],
  loading: false,
  error: null,

  fetchWarehouses: async () => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar almacenes" }); return; }
    const data = await res.json();
    set({ warehouses: data, loading: false });
  },

  fetchWarehouse: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${id}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Almacen no encontrado" }); return; }
    const data = await res.json();
    set({ selectedWarehouse: data, loading: false });
  },

  createWarehouse: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses`, {
      method: "POST", headers, body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      set({ loading: false, error: err.error || "Error al crear" });
      return false;
    }
    set({ loading: false });
    return true;
  },

  updateWarehouse: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${id}`, {
      method: "PUT", headers, body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      set({ loading: false, error: err.error || "Error al actualizar" });
      return false;
    }
    const updated = await res.json();
    set((s) => ({
      loading: false,
      selectedWarehouse: updated,
      warehouses: s.warehouses.map((w) => w.id === id ? updated : w),
    }));
    return true;
  },

  reconfigureWarehouse: async (id, layout, config) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${id}/reconfigure`, {
      method: "POST", headers, body: JSON.stringify({ layout, config }),
    });
    if (!res.ok) {
      const err = await res.json();
      set({ loading: false, error: err.error || "Error al reconfigurar" });
      return { success: false };
    }
    const data = await res.json();
    set({ loading: false });
    await get().fetchLocations(id);
    await get().fetchWarehouse(id);
    return { success: true, lost_codes: data.lost_codes };
  },

  deleteWarehouse: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${id}`, { method: "DELETE", headers });
    if (!res.ok) { set({ loading: false, error: "Error al eliminar" }); return false; }
    set((s) => ({ loading: false, warehouses: s.warehouses.filter((w) => w.id !== id) }));
    return true;
  },

  fetchLocations: async (warehouseId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${warehouseId}/locations`, { headers });
    if (!res.ok) return;
    const data = await res.json();
    set({ locations: data });
  },

  fetchMembers: async (warehouseId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${warehouseId}/members`, { headers });
    if (!res.ok) return;
    const data = await res.json();
    set({ members: data });
  },

  addMember: async (warehouseId, userId, role = "operario") => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${warehouseId}/members`, {
      method: "POST", headers, body: JSON.stringify({ user_id: userId, role }),
    });
    if (!res.ok) {
      const err = await res.json();
      set({ error: err.error || "Error al agregar miembro" });
      return false;
    }
    await get().fetchMembers(warehouseId);
    return true;
  },

  updateMemberRole: async (warehouseId, userId, role) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${warehouseId}/members/${userId}`, {
      method: "PUT", headers, body: JSON.stringify({ role }),
    });
    if (!res.ok) { set({ error: "Error al actualizar rol" }); return false; }
    await get().fetchMembers(warehouseId);
    return true;
  },

  removeMember: async (warehouseId, userId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/warehouses/${warehouseId}/members/${userId}`, {
      method: "DELETE", headers,
    });
    if (!res.ok) { set({ error: "Error al eliminar miembro" }); return false; }
    set((s) => ({ members: s.members.filter((m) => m.user_id !== userId) }));
    return true;
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedWarehouse: null, locations: [], members: [] }),
}));
