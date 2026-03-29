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

    const [{ data: inventory }, { data: reservations }] = await Promise.all([
      supabaseAdmin.from("inventory").select("product_id, quantity"),
      supabaseAdmin.from("stock_reservations").select("product_id, quantity").eq("status", "active"),
    ]);

    const stockMap: Record<string, number> = {};
    (inventory || []).forEach((e: any) => {
      stockMap[e.product_id] = (stockMap[e.product_id] || 0) + e.quantity;
    });

    const reservedMap: Record<string, number> = {};
    (reservations || []).forEach((r: any) => {
      reservedMap[r.product_id] = (reservedMap[r.product_id] || 0) + r.quantity;
    });

    const products = (data || []).map((p: any) => {
      const total = stockMap[p.id] || 0;
      const reserved = reservedMap[p.id] || 0;
      return { ...p, total_stock: total, reserved_stock: reserved, available_stock: total - reserved };
    });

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

  // Timeline: historial completo de un producto
  static async getTimeline(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { type, from, to, limit: limitStr } = req.query;
    const limit = parseInt(limitStr as string) || 50;

    let query = supabaseAdmin
      .from("movements")
      .select("*")
      .eq("product_id", id);

    if (type) query = query.eq("type", type as string);
    if (from) query = query.gte("created_at", from as string);
    if (to) query = query.lte("created_at", (to as string) + "T23:59:59");

    const { data, error } = await query
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) { res.status(500).json({ error: error.message }); return; }

    // Enriquecer con nombres
    const warehouseIds = [...new Set((data || []).map((m: any) => m.warehouse_id).filter(Boolean))];
    const locationIds = [...new Set((data || []).map((m: any) => m.location_id).filter(Boolean))];
    const userIds = [...new Set((data || []).map((m: any) => m.user_id).filter(Boolean))];

    const [warehousesRes, locationsRes, profilesRes] = await Promise.all([
      warehouseIds.length ? supabaseAdmin.from("warehouses").select("id, name").in("id", warehouseIds) : { data: [] },
      locationIds.length ? supabaseAdmin.from("locations").select("id, code").in("id", locationIds) : { data: [] },
      userIds.length ? supabaseAdmin.from("profiles").select("id, full_name").in("id", userIds) : { data: [] },
    ]);

    const warehousesMap = Object.fromEntries((warehousesRes.data || []).map((w: any) => [w.id, w]));
    const locationsMap = Object.fromEntries((locationsRes.data || []).map((l: any) => [l.id, l]));
    const profilesMap = Object.fromEntries((profilesRes.data || []).map((p: any) => [p.id, p]));

    const enriched = (data || []).map((m: any) => ({
      ...m,
      warehouse_name: warehousesMap[m.warehouse_id]?.name || null,
      location_code: locationsMap[m.location_id]?.code || null,
      user_full_name: profilesMap[m.user_id]?.full_name || null,
    }));

    res.json(enriched);
  }

  // Sugerencia de ubicación óptima para un producto
  static async suggestLocation(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { warehouse_id } = req.query;

    if (!warehouse_id) {
      res.status(400).json({ error: "warehouse_id es obligatorio" });
      return;
    }

    try {
      // 1. Traer el producto (categoría)
      const { data: product } = await supabaseAdmin
        .from("products")
        .select("id, category_id")
        .eq("id", id)
        .single();

      if (!product) { res.status(404).json({ error: "Producto no encontrado" }); return; }

      // 2. Traer ubicaciones del almacén
      const { data: allLocations } = await supabaseAdmin
        .from("locations")
        .select("id, code, label, occupied")
        .eq("warehouse_id", warehouse_id);

      if (!allLocations || allLocations.length === 0) {
        res.json({ suggestions: [], reason: "El almacen no tiene ubicaciones" });
        return;
      }

      // 3. Traer inventario del almacén con categoría del producto
      const { data: warehouseInventory } = await supabaseAdmin
        .from("inventory")
        .select("location_id, quantity, product_id, products(category_id)")
        .eq("warehouse_id", warehouse_id);

      // Mapa de ocupación y categorías por ubicación
      const locationOccupancy: Record<string, number> = {};
      const locationCategories: Record<string, Set<string>> = {};

      (warehouseInventory || []).forEach((inv: any) => {
        locationOccupancy[inv.location_id] = (locationOccupancy[inv.location_id] || 0) + inv.quantity;
        if (inv.products?.category_id) {
          if (!locationCategories[inv.location_id]) locationCategories[inv.location_id] = new Set();
          locationCategories[inv.location_id].add(inv.products.category_id);
        }
      });

      // 4. Contar movimientos recientes por ubicación (actividad)
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const { data: recentMovements } = await supabaseAdmin
        .from("movements")
        .select("location_id")
        .eq("warehouse_id", warehouse_id)
        .gte("created_at", thirtyDaysAgo.toISOString());

      const locationActivity: Record<string, number> = {};
      (recentMovements || []).forEach((m: any) => {
        if (m.location_id) locationActivity[m.location_id] = (locationActivity[m.location_id] || 0) + 1;
      });

      // 5. Scoring
      const scored = allLocations.map((loc: any) => {
        let score = 0;
        const reasons: string[] = [];

        // Preferir ubicaciones vacías
        if (!loc.occupied) {
          score += 50;
          reasons.push("Ubicacion vacia");
        }

        // Preferir ubicaciones con misma categoría
        if (product.category_id && locationCategories[loc.id]?.has(product.category_id)) {
          score += 30;
          reasons.push("Misma categoria");
        }

        // Penalizar ubicaciones muy cargadas
        const occupancy = locationOccupancy[loc.id] || 0;
        if (occupancy === 0) {
          score += 20;
        } else if (occupancy < 50) {
          score += 10;
        }

        // Preferir ubicaciones con alta actividad (fácil acceso)
        const activity = locationActivity[loc.id] || 0;
        if (activity > 5) {
          score += 10;
          reasons.push("Alta actividad");
        }

        // Verificar si el producto ya está ahí
        const alreadyHere = (warehouseInventory || []).some((inv: any) => inv.location_id === loc.id && inv.product_id === id);
        if (alreadyHere) {
          score += 40;
          reasons.push("Producto ya presente");
        }

        return { ...loc, score, reasons, current_stock: occupancy };
      });

      scored.sort((a: any, b: any) => b.score - a.score);

      res.json({ suggestions: scored.slice(0, 5) });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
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
