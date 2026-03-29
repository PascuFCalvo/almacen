import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";

export class SerialNumbersController {
  // Listar (filtro por producto, status, búsqueda por serial)
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { product_id, status, search, limit: limitStr } = req.query;
      const limit = parseInt(limitStr as string) || 100;

      let query = supabaseAdmin
        .from("serial_numbers")
        .select("*, products(name, sku), warehouses(name), locations(code), batches(batch_number)");

      if (product_id) query = query.eq("product_id", product_id as string);
      if (status) query = query.eq("status", status as string);
      if (search) query = query.ilike("serial", `%${search}%`);

      const { data, error } = await query.order("created_at", { ascending: false }).limit(limit);
      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Buscar por serial exacto
  static async getBySerial(req: Request, res: Response): Promise<void> {
    const { serial } = req.params;
    try {
      const { data, error } = await supabaseAdmin
        .from("serial_numbers")
        .select("*, products(name, sku), warehouses(name), locations(code), batches(batch_number)")
        .eq("serial", serial)
        .single();

      if (error) { res.status(404).json({ error: "Numero de serie no encontrado" }); return; }

      // Traer historial de movimientos que mencionen este serial
      const { data: movements } = await supabaseAdmin
        .from("movements")
        .select("*")
        .eq("product_id", data.product_id)
        .order("created_at", { ascending: false })
        .limit(20);

      res.json({ ...data, movements: movements || [] });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Registrar serials (bulk)
  static async create(req: Request, res: Response): Promise<void> {
    const { product_id, serials, warehouse_id, location_id, batch_id } = req.body;

    if (!product_id || !serials || !Array.isArray(serials) || serials.length === 0) {
      res.status(400).json({ error: "product_id y serials (array) son obligatorios" });
      return;
    }

    try {
      const records = serials.map((serial: string) => ({
        product_id,
        serial: serial.trim(),
        warehouse_id: warehouse_id ?? null,
        location_id: location_id ?? null,
        batch_id: batch_id ?? null,
        status: "in_stock",
      }));

      const { data, error } = await supabaseAdmin
        .from("serial_numbers")
        .insert(records)
        .select("*, products(name, sku)");

      if (error) {
        if (error.code === "23505") {
          res.status(409).json({ error: "Uno o mas numeros de serie ya existen" });
          return;
        }
        res.status(500).json({ error: error.message });
        return;
      }

      res.status(201).json({ created: data?.length || 0, serials: data });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Actualizar status de un serial
  static async updateStatus(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { status, warehouse_id, location_id, notes } = req.body;

    if (!status) {
      res.status(400).json({ error: "status es obligatorio" });
      return;
    }

    try {
      const update: Record<string, any> = { status };
      if (warehouse_id !== undefined) update.warehouse_id = warehouse_id;
      if (location_id !== undefined) update.location_id = location_id;
      if (notes !== undefined) update.notes = notes;

      const { data, error } = await supabaseAdmin
        .from("serial_numbers")
        .update(update)
        .eq("id", id)
        .select("*, products(name, sku), warehouses(name), locations(code)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Eliminar serial
  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    try {
      const { error } = await supabaseAdmin.from("serial_numbers").delete().eq("id", id);
      if (error) { res.status(500).json({ error: error.message }); return; }
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
