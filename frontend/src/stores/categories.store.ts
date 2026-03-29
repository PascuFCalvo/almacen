import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
}

interface CategoriesState {
  categories: Category[];
  loading: boolean;
  error: string | null;
  fetchCategories: () => Promise<void>;
  createCategory: (name: string, description?: string) => Promise<boolean>;
  updateCategory: (id: string, name: string, description?: string) => Promise<boolean>;
  deleteCategory: (id: string) => Promise<boolean>;
  clearError: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useCategoriesStore = create<CategoriesState>((set) => ({
  categories: [],
  loading: false,
  error: null,

  fetchCategories: async () => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/categories`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar categorias" }); return; }
    set({ categories: await res.json(), loading: false });
  },

  createCategory: async (name, description) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/categories`, { method: "POST", headers, body: JSON.stringify({ name, description }) });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    const created = await res.json();
    set((s) => ({ categories: [...s.categories, created] }));
    return true;
  },

  updateCategory: async (id, name, description) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/categories/${id}`, { method: "PUT", headers, body: JSON.stringify({ name, description }) });
    if (!res.ok) { set({ error: "Error al actualizar" }); return false; }
    const updated = await res.json();
    set((s) => ({ categories: s.categories.map((c) => c.id === id ? updated : c) }));
    return true;
  },

  deleteCategory: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/categories/${id}`, { method: "DELETE", headers });
    if (!res.ok) { set({ error: "Error al eliminar" }); return false; }
    set((s) => ({ categories: s.categories.filter((c) => c.id !== id) }));
    return true;
  },

  clearError: () => set({ error: null }),
}));
