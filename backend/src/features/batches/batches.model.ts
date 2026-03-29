export interface Batch {
  id: string;
  product_id: string;
  batch_number: string;
  expiry_date: string | null;
  manufacturing_date: string | null;
  notes: string | null;
  created_at: string;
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
