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
  image_url: string | null;
  created_at: string;
  updated_at: string;
  // joined
  categories?: { name: string };
}

export interface CreateProductDto {
  sku: string;
  name: string;
  barcode?: string;
  description?: string;
  category_id?: string;
  supplier?: string;
  price?: number;
  unit?: ProductUnit;
  weight?: number;
  dimensions?: string;
  min_stock?: number;
  max_stock?: number;
  image_url?: string;
}

export interface InventoryEntry {
  id: string;
  product_id: string;
  location_id: string;
  warehouse_id: string;
  quantity: number;
  created_at: string;
  updated_at: string;
  // joined
  locations?: { code: string; label: string };
  warehouses?: { name: string };
  products?: { name: string; sku: string };
}
