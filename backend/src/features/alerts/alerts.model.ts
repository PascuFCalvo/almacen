export type AlertType = "below_min" | "above_max";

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

export const ALERT_LABELS: Record<AlertType, string> = {
  below_min: "Bajo minimo",
  above_max: "Sobre maximo",
};
