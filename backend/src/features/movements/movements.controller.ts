import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MovementsService } from "./movements.service";
import { MovementType } from "./movements.model";

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? null;
}

export class MovementsController {
  static async getAll(req: Request, res: Response): Promise<void> {
    const { product_id, warehouse_id, type, limit: limitStr } = req.query;
    const limit = parseInt(limitStr as string) || 50;

    let query = supabaseAdmin
      .from("movements")
      .select("*");

    if (product_id) query = query.eq("product_id", product_id as string);
    if (warehouse_id) query = query.eq("warehouse_id", warehouse_id as string);
    if (type) query = query.eq("type", type as string);

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) { res.status(500).json({ error: error.message }); return; }

    // Enriquecer con nombres
    const productIds = [...new Set((data || []).map((m: any) => m.product_id).filter(Boolean))];
    const warehouseIds = [...new Set((data || []).map((m: any) => m.warehouse_id).filter(Boolean))];
    const locationIds = [...new Set((data || []).map((m: any) => m.location_id).filter(Boolean))];
    const userIds = [...new Set((data || []).map((m: any) => m.user_id).filter(Boolean))];

    const [productsRes, warehousesRes, locationsRes, profilesRes] = await Promise.all([
      productIds.length ? supabaseAdmin.from("products").select("id, name, sku").in("id", productIds) : { data: [] },
      warehouseIds.length ? supabaseAdmin.from("warehouses").select("id, name").in("id", warehouseIds) : { data: [] },
      locationIds.length ? supabaseAdmin.from("locations").select("id, code").in("id", locationIds) : { data: [] },
      userIds.length ? supabaseAdmin.from("profiles").select("id, full_name").in("id", userIds) : { data: [] },
    ]);

    const productsMap = Object.fromEntries((productsRes.data || []).map((p: any) => [p.id, p]));
    const warehousesMap = Object.fromEntries((warehousesRes.data || []).map((w: any) => [w.id, w]));
    const locationsMap = Object.fromEntries((locationsRes.data || []).map((l: any) => [l.id, l]));
    const profilesMap = Object.fromEntries((profilesRes.data || []).map((p: any) => [p.id, p]));

    const enriched = (data || []).map((m: any) => ({
      ...m,
      products: productsMap[m.product_id] || null,
      warehouses: warehousesMap[m.warehouse_id] || null,
      locations: locationsMap[m.location_id] || null,
      user_full_name: profilesMap[m.user_id]?.full_name || null,
    }));

    res.status(200).json(enriched);
  }

  // Entrada de stock (proveedor)
  static async stockEntry(req: Request, res: Response): Promise<void> {
    const { product_id, warehouse_id, location_id, quantity, notes } = req.body;

    if (!product_id || !warehouse_id || !location_id || !quantity) {
      res.status(400).json({ error: "product_id, warehouse_id, location_id y quantity son obligatorios" });
      return;
    }

    // Verificar si ya existe inventario en esa ubicacion
    const { data: existing } = await supabaseAdmin
      .from("inventory").select("id, quantity").eq("product_id", product_id).eq("location_id", location_id).single();

    if (existing) {
      // Sumar a la cantidad existente
      const newQty = existing.quantity + quantity;
      await supabaseAdmin.from("inventory").update({ quantity: newQty }).eq("id", existing.id);
    } else {
      // Crear nuevo registro
      await supabaseAdmin.from("inventory").insert({ product_id, location_id, warehouse_id, quantity });
    }

    await MovementsService.log({
      type: "stock_entry",
      product_id, warehouse_id, location_id, quantity,
      previous_quantity: existing?.quantity ?? 0,
      user_id: getUserId(req),
      notes,
    });

    res.status(201).json({ message: "Entrada registrada", quantity });
  }

  // Salida de stock (expedicion)
  static async stockExit(req: Request, res: Response): Promise<void> {
    const { product_id, warehouse_id, location_id, quantity, notes } = req.body;

    if (!product_id || !warehouse_id || !location_id || !quantity) {
      res.status(400).json({ error: "product_id, warehouse_id, location_id y quantity son obligatorios" });
      return;
    }

    const { data: existing } = await supabaseAdmin
      .from("inventory").select("id, quantity").eq("product_id", product_id).eq("location_id", location_id).single();

    if (!existing || existing.quantity < quantity) {
      res.status(400).json({ error: "Stock insuficiente en esta ubicacion" });
      return;
    }

    const newQty = existing.quantity - quantity;
    await supabaseAdmin.from("inventory").update({ quantity: newQty }).eq("id", existing.id);

    await MovementsService.log({
      type: "stock_exit",
      product_id, warehouse_id, location_id, quantity,
      previous_quantity: existing.quantity,
      user_id: getUserId(req),
      notes,
    });

    res.status(200).json({ message: "Salida registrada", remaining: newQty });
  }

  // Mover stock entre ubicaciones
  static async moveStock(req: Request, res: Response): Promise<void> {
    const { product_id, from_warehouse_id, from_location_id, to_warehouse_id, to_location_id, quantity, notes } = req.body;

    if (!product_id || !from_location_id || !to_location_id || !quantity || !from_warehouse_id || !to_warehouse_id) {
      res.status(400).json({ error: "product_id, from/to warehouse_id, from/to location_id y quantity son obligatorios" });
      return;
    }

    // Verificar stock en origen
    const { data: fromEntry } = await supabaseAdmin
      .from("inventory").select("id, quantity").eq("product_id", product_id).eq("location_id", from_location_id).single();

    if (!fromEntry || fromEntry.quantity < quantity) {
      res.status(400).json({ error: "Stock insuficiente en la ubicacion de origen" });
      return;
    }

    // Restar del origen
    const newFromQty = fromEntry.quantity - quantity;
    await supabaseAdmin.from("inventory").update({ quantity: newFromQty }).eq("id", fromEntry.id);

    // Sumar al destino
    const { data: toEntry } = await supabaseAdmin
      .from("inventory").select("id, quantity").eq("product_id", product_id).eq("location_id", to_location_id).single();

    if (toEntry) {
      await supabaseAdmin.from("inventory").update({ quantity: toEntry.quantity + quantity }).eq("id", toEntry.id);
    } else {
      await supabaseAdmin.from("inventory").insert({ product_id, location_id: to_location_id, warehouse_id: to_warehouse_id, quantity });
    }

    await MovementsService.log({
      type: "stock_moved",
      product_id,
      warehouse_id: from_warehouse_id,
      location_id: from_location_id,
      to_warehouse_id,
      to_location_id,
      quantity,
      previous_quantity: fromEntry.quantity,
      user_id: getUserId(req),
      notes,
    });

    res.status(200).json({ message: "Stock movido", from_remaining: newFromQty });
  }
}
