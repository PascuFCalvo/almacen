import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MovementsService } from "../movements/movements.service";

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? null;
}

export class ProductsController {
  static async getAll(_req: Request, res: Response): Promise<void> {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select("*, categories(name)")
      .order("name", { ascending: true });

    if (error) { res.status(500).json({ error: error.message }); return; }

    const { data: inventory } = await supabaseAdmin
      .from("inventory")
      .select("product_id, quantity");

    const stockMap: Record<string, number> = {};
    (inventory || []).forEach((e: any) => {
      stockMap[e.product_id] = (stockMap[e.product_id] || 0) + e.quantity;
    });

    const products = (data || []).map((p: any) => ({
      ...p,
      total_stock: stockMap[p.id] || 0,
    }));

    res.status(200).json(products);
  }

  static async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("products").select("*, categories(name)").eq("id", id).single();

    if (error) { res.status(404).json({ error: "Producto no encontrado" }); return; }
    res.status(200).json(data);
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { sku, name } = req.body;
    if (!sku || !name) { res.status(400).json({ error: "sku y name son obligatorios" }); return; }

    const { data, error } = await supabaseAdmin
      .from("products").insert(req.body).select("*, categories(name)").single();

    if (error) { res.status(409).json({ error: error.message }); return; }

    await MovementsService.log({
      type: "product_created",
      product_id: data.id,
      user_id: getUserId(req),
      metadata: { sku: data.sku, name: data.name },
    });

    res.status(201).json(data);
  }

  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    // Obtener estado anterior para el log
    const { data: before } = await supabaseAdmin
      .from("products").select("name, sku, price").eq("id", id).single();

    const { data, error } = await supabaseAdmin
      .from("products").update(req.body).eq("id", id).select("*, categories(name)").single();

    if (error) { res.status(500).json({ error: error.message }); return; }

    await MovementsService.log({
      type: "product_updated",
      product_id: id,
      user_id: getUserId(req),
      metadata: { before, after: { name: data.name, sku: data.sku, price: data.price } },
    });

    res.status(200).json(data);
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    // Obtener info antes de borrar
    const { data: product } = await supabaseAdmin
      .from("products").select("name, sku").eq("id", id).single();

    const { error } = await supabaseAdmin.from("products").delete().eq("id", id).single();

    if (error) { res.status(500).json({ error: error.message }); return; }

    await MovementsService.log({
      type: "product_deleted",
      product_id: id,
      user_id: getUserId(req),
      metadata: { sku: product?.sku, name: product?.name },
    });

    res.status(204).send();
  }

  static async getInventory(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("inventory")
      .select("*, locations(code, label), warehouses(name)")
      .eq("product_id", id)
      .order("created_at", { ascending: true });

    if (error) { res.status(500).json({ error: error.message }); return; }

    const totalStock = (data || []).reduce((sum: number, e: any) => sum + e.quantity, 0);
    res.status(200).json({ entries: data, total_stock: totalStock });
  }

  static async addToLocation(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { location_id, warehouse_id, quantity } = req.body;

    if (!location_id || !warehouse_id || quantity === undefined) {
      res.status(400).json({ error: "location_id, warehouse_id y quantity son obligatorios" });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from("inventory")
      .insert({ product_id: id, location_id, warehouse_id, quantity })
      .select("*, locations(code, label), warehouses(name)")
      .single();

    if (error) {
      if (error.code === "23505") {
        res.status(409).json({ error: "El producto ya esta en esta ubicacion. Usa PUT para actualizar cantidad." });
        return;
      }
      res.status(500).json({ error: error.message });
      return;
    }

    await MovementsService.log({
      type: "stock_assigned",
      product_id: id,
      warehouse_id,
      location_id,
      quantity,
      user_id: getUserId(req),
      metadata: { location_code: data.locations?.code },
    });

    res.status(201).json(data);
  }

  static async updateQuantity(req: Request, res: Response): Promise<void> {
    const { id, inventoryId } = req.params;
    const { quantity, reason } = req.body;

    if (quantity === undefined || quantity < 0) {
      res.status(400).json({ error: "quantity es obligatorio y debe ser >= 0" });
      return;
    }

    // Obtener cantidad anterior
    const { data: before } = await supabaseAdmin
      .from("inventory").select("quantity, warehouse_id, location_id").eq("id", inventoryId).single();

    const { data, error } = await supabaseAdmin
      .from("inventory")
      .update({ quantity })
      .eq("id", inventoryId)
      .eq("product_id", id)
      .select("*, locations(code, label), warehouses(name)")
      .single();

    if (error) { res.status(500).json({ error: error.message }); return; }

    await MovementsService.log({
      type: "stock_adjusted",
      product_id: id,
      warehouse_id: before?.warehouse_id,
      location_id: before?.location_id,
      quantity,
      previous_quantity: before?.quantity,
      user_id: getUserId(req),
      notes: reason || null,
      metadata: { location_code: data.locations?.code },
    });

    res.status(200).json(data);
  }

  static async removeFromLocation(req: Request, res: Response): Promise<void> {
    const { id, inventoryId } = req.params;

    // Obtener info antes de borrar
    const { data: entry } = await supabaseAdmin
      .from("inventory").select("quantity, warehouse_id, location_id, locations(code)").eq("id", inventoryId).single();

    const { error } = await supabaseAdmin
      .from("inventory").delete().eq("id", inventoryId).eq("product_id", id).single();

    if (error) { res.status(500).json({ error: error.message }); return; }

    await MovementsService.log({
      type: "stock_removed",
      product_id: id,
      warehouse_id: entry?.warehouse_id,
      location_id: entry?.location_id,
      quantity: entry?.quantity,
      user_id: getUserId(req),
      metadata: { location_code: (entry as any)?.locations?.code },
    });

    res.status(204).send();
  }
}
