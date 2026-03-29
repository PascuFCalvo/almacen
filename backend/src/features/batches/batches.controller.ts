import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";

export class BatchesController {
  // Listar lotes (filtro por producto opcional)
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { product_id } = req.query;

      let query = supabaseAdmin.from("batches").select("*, products(name, sku)");
      if (product_id) query = query.eq("product_id", product_id as string);

      const { data, error } = await query.order("created_at", { ascending: false });
      if (error) { res.status(500).json({ error: error.message }); return; }

      // Agregar stock total por lote
      const batchIds = (data || []).map((b: any) => b.id);
      let inventoryByBatch: Record<string, number> = {};

      if (batchIds.length > 0) {
        const { data: inv } = await supabaseAdmin
          .from("inventory")
          .select("batch_id, quantity")
          .in("batch_id", batchIds);

        (inv || []).forEach((e: any) => {
          inventoryByBatch[e.batch_id] = (inventoryByBatch[e.batch_id] || 0) + e.quantity;
        });
      }

      const enriched = (data || []).map((b: any) => ({
        ...b,
        total_quantity: inventoryByBatch[b.id] || 0,
      }));

      res.json(enriched);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Crear lote
  static async create(req: Request, res: Response): Promise<void> {
    const { product_id, batch_number, expiry_date, manufacturing_date, notes } = req.body;

    if (!product_id || !batch_number) {
      res.status(400).json({ error: "product_id y batch_number son obligatorios" });
      return;
    }

    try {
      const { data, error } = await supabaseAdmin
        .from("batches")
        .insert({
          product_id,
          batch_number,
          expiry_date: expiry_date ?? null,
          manufacturing_date: manufacturing_date ?? null,
          notes: notes ?? null,
        })
        .select("*, products(name, sku)")
        .single();

      if (error) {
        if (error.code === "23505") {
          res.status(409).json({ error: "Ya existe un lote con ese numero para este producto" });
          return;
        }
        res.status(500).json({ error: error.message });
        return;
      }

      res.status(201).json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Actualizar lote
  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { batch_number, expiry_date, manufacturing_date, notes } = req.body;

    try {
      const { data, error } = await supabaseAdmin
        .from("batches")
        .update({ batch_number, expiry_date, manufacturing_date, notes })
        .eq("id", id)
        .select("*, products(name, sku)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Eliminar lote
  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { error } = await supabaseAdmin.from("batches").delete().eq("id", id);
      if (error) { res.status(500).json({ error: error.message }); return; }
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Alertas de caducidad: lotes que vencen en los proximos X dias
  static async expiryAlerts(req: Request, res: Response): Promise<void> {
    const days = parseInt(req.query.days as string) || 30;

    try {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + days);

      const { data: batches, error } = await supabaseAdmin
        .from("batches")
        .select("id, batch_number, product_id, expiry_date, products(name, sku)")
        .not("expiry_date", "is", null)
        .lte("expiry_date", futureDate.toISOString().split("T")[0])
        .order("expiry_date", { ascending: true });

      if (error) { res.status(500).json({ error: error.message }); return; }

      // Stock por lote
      const batchIds = (batches || []).map((b: any) => b.id);
      let invMap: Record<string, number> = {};

      if (batchIds.length > 0) {
        const { data: inv } = await supabaseAdmin
          .from("inventory").select("batch_id, quantity").in("batch_id", batchIds);
        (inv || []).forEach((e: any) => {
          invMap[e.batch_id] = (invMap[e.batch_id] || 0) + e.quantity;
        });
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const alerts = (batches || [])
        .filter((b: any) => (invMap[b.id] || 0) > 0)
        .map((b: any) => {
          const expiry = new Date(b.expiry_date);
          const daysRemaining = Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
          return {
            batch_id: b.id,
            batch_number: b.batch_number,
            product_id: b.product_id,
            product_name: b.products?.name,
            sku: b.products?.sku,
            expiry_date: b.expiry_date,
            days_remaining: daysRemaining,
            total_quantity: invMap[b.id] || 0,
          };
        });

      const expired = alerts.filter((a: any) => a.days_remaining <= 0).length;
      const expiring_soon = alerts.filter((a: any) => a.days_remaining > 0).length;

      res.json({ total: alerts.length, expired, expiring_soon, days, alerts });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
