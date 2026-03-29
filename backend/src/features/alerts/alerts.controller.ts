import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { StockAlert } from "./alerts.model";

export class AlertsController {
  static async getAll(req: Request, res: Response): Promise<void> {
    const { type } = req.query;

    try {
      // Traer productos con umbrales definidos
      const { data: products, error } = await supabaseAdmin
        .from("products")
        .select("id, sku, name, min_stock, max_stock, categories(name)")
        .order("name", { ascending: true });

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      // Traer inventario agregado
      const { data: inventory } = await supabaseAdmin
        .from("inventory")
        .select("product_id, quantity");

      const stockMap: Record<string, number> = {};
      (inventory || []).forEach((e: any) => {
        stockMap[e.product_id] = (stockMap[e.product_id] || 0) + e.quantity;
      });

      const alerts: StockAlert[] = [];

      for (const p of products || []) {
        const totalStock = stockMap[p.id] || 0;
        const categoryName = (p as any).categories?.name || null;

        // Alerta de stock bajo mínimo
        if (p.min_stock > 0 && totalStock < p.min_stock) {
          if (!type || type === "below_min") {
            alerts.push({
              product_id: p.id,
              sku: p.sku,
              name: p.name,
              type: "below_min",
              total_stock: totalStock,
              min_stock: p.min_stock,
              max_stock: p.max_stock,
              difference: p.min_stock - totalStock,
              category_name: categoryName,
            });
          }
        }

        // Alerta de stock sobre máximo
        if (p.max_stock > 0 && totalStock > p.max_stock) {
          if (!type || type === "above_max") {
            alerts.push({
              product_id: p.id,
              sku: p.sku,
              name: p.name,
              type: "above_max",
              total_stock: totalStock,
              min_stock: p.min_stock,
              max_stock: p.max_stock,
              difference: totalStock - p.max_stock,
              category_name: categoryName,
            });
          }
        }
      }

      // Ordenar por diferencia descendente (más urgente primero)
      alerts.sort((a, b) => b.difference - a.difference);

      res.json({
        total: alerts.length,
        below_min: alerts.filter((a) => a.type === "below_min").length,
        above_max: alerts.filter((a) => a.type === "above_max").length,
        alerts,
      });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
