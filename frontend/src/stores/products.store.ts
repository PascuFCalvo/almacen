import { create } from "zustand";
import { supabase } from "@/lib/supabase";

export type ProductUnit = "unidad" | "kg" | "litro" | "metro" | "caja" | "palet";

export interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: string | null;
  supplier: string | null;
  price: number;
  unit: ProductUnit;
  weight: number | null;
  dimensions: string | null;
  min_stock: number;
  max_stock: number;
  total_stock: number;
  reserved_stock: number;
  available_stock: number;
  image_url: string | null;
  created_at: string;
  categories?: { name: string } | null;
}

export interface InventoryEntry {
  id: string;
  product_id: string;
  location_id: string;
  warehouse_id: string;
  quantity: number;
  locations?: { code: string; label: string };
  warehouses?: { name: string };
}

interface ProductsState {
  products: Product[];
  selectedProduct: Product | null;
  inventory: InventoryEntry[];
  totalStock: number;
  loading: boolean;
  error: string | null;

  fetchProducts: () => Promise<void>;
  fetchProduct: (id: string) => Promise<void>;
  createProduct: (data: Record<string, unknown>) => Promise<boolean>;
  updateProduct: (id: string, data: Record<string, unknown>) => Promise<boolean>;
  deleteProduct: (id: string) => Promise<boolean>;

  fetchInventory: (productId: string) => Promise<void>;
  addToLocation: (productId: string, locationId: string, warehouseId: string, quantity: number) => Promise<boolean>;
  updateQuantity: (productId: string, inventoryId: string, quantity: number) => Promise<boolean>;
  removeFromLocation: (productId: string, inventoryId: string) => Promise<boolean>;

  fetchTimeline: (productId: string, params?: { type?: string; from?: string; to?: string }) => Promise<any[]>;
  fetchSuggestedLocations: (productId: string, warehouseId: string) => Promise<any[]>;

  clearError: () => void;
  clearSelected: () => void;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  return { "Content-Type": "application/json", Authorization: `Bearer ${data.session?.access_token}` };
}

export const useProductsStore = create<ProductsState>((set, get) => ({
  products: [],
  selectedProduct: null,
  inventory: [],
  totalStock: 0,
  loading: false,
  error: null,

  fetchProducts: async () => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products`, { headers });
    if (!res.ok) { set({ loading: false, error: "Error al cargar productos" }); return; }
    set({ products: await res.json(), loading: false });
  },

  fetchProduct: async (id) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${id}`, { headers });
    if (!res.ok) { set({ loading: false, error: "Producto no encontrado" }); return; }
    set({ selectedProduct: await res.json(), loading: false });
  },

  createProduct: async (data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products`, { method: "POST", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error || "Error al crear" }); return false; }
    set({ loading: false });
    return true;
  },

  updateProduct: async (id, data) => {
    set({ loading: true, error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${id}`, { method: "PUT", headers, body: JSON.stringify(data) });
    if (!res.ok) { const err = await res.json(); set({ loading: false, error: err.error }); return false; }
    const updated = await res.json();
    set((s) => ({ loading: false, selectedProduct: updated, products: s.products.map((p) => p.id === id ? updated : p) }));
    return true;
  },

  deleteProduct: async (id) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${id}`, { method: "DELETE", headers });
    if (!res.ok) { set({ error: "Error al eliminar" }); return false; }
    set((s) => ({ products: s.products.filter((p) => p.id !== id) }));
    return true;
  },

  fetchInventory: async (productId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${productId}/inventory`, { headers });
    if (!res.ok) return;
    const data = await res.json();
    set({ inventory: data.entries, totalStock: data.total_stock });
  },

  addToLocation: async (productId, locationId, warehouseId, quantity) => {
    set({ error: null });
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${productId}/inventory`, {
      method: "POST", headers, body: JSON.stringify({ location_id: locationId, warehouse_id: warehouseId, quantity }),
    });
    if (!res.ok) { const err = await res.json(); set({ error: err.error }); return false; }
    await get().fetchInventory(productId);
    return true;
  },

  updateQuantity: async (productId, inventoryId, quantity) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${productId}/inventory/${inventoryId}`, {
      method: "PUT", headers, body: JSON.stringify({ quantity }),
    });
    if (!res.ok) { set({ error: "Error al actualizar cantidad" }); return false; }
    await get().fetchInventory(productId);
    return true;
  },

  removeFromLocation: async (productId, inventoryId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${productId}/inventory/${inventoryId}`, { method: "DELETE", headers });
    if (!res.ok) { set({ error: "Error al quitar" }); return false; }
    await get().fetchInventory(productId);
    return true;
  },

  fetchTimeline: async (productId, params?) => {
    const headers = await authHeaders();
    const query = new URLSearchParams();
    if (params?.type) query.set("type", params.type);
    if (params?.from) query.set("from", params.from);
    if (params?.to) query.set("to", params.to);
    const res = await fetch(`${API_URL}/products/${productId}/timeline?${query}`, { headers });
    if (!res.ok) return [];
    return res.json();
  },

  fetchSuggestedLocations: async (productId, warehouseId) => {
    const headers = await authHeaders();
    const res = await fetch(`${API_URL}/products/${productId}/suggest-location?warehouse_id=${warehouseId}`, { headers });
    if (!res.ok) return [];
    const data = await res.json();
    return data.suggestions || [];
  },

  clearError: () => set({ error: null }),
  clearSelected: () => set({ selectedProduct: null, inventory: [], totalStock: 0 }),
}));
