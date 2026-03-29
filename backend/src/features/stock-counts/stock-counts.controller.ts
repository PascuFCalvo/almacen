import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MovementsService } from "../movements/movements.service";

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? null;
}

export class StockCountsController {
  // Listar conteos
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { status, warehouse_id } = req.query;

      let query = supabaseAdmin.from("stock_counts").select("*, warehouses(name)");
      if (status) query = query.eq("status", status as string);
      if (warehouse_id) query = query.eq("warehouse_id", warehouse_id as string);

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Detalle con lineas
  static async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    try {
      const { data, error } = await supabaseAdmin
        .from("stock_counts")
        .select("*, warehouses(name)")
        .eq("id", id)
        .single();

      if (error) { res.status(404).json({ error: "Conteo no encontrado" }); return; }

      const { data: lines } = await supabaseAdmin
        .from("stock_count_lines")
        .select("*, products(name, sku), locations(code)")
        .eq("count_id", id);

      res.json({ ...data, lines: lines || [] });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Crear conteo: genera lineas a partir del inventario actual del almacen
  static async create(req: Request, res: Response): Promise<void> {
    const { warehouse_id, notes } = req.body;
    const userId = getUserId(req);

    if (!warehouse_id) {
      res.status(400).json({ error: "warehouse_id es obligatorio" });
      return;
    }

    try {
      // Traer inventario del almacen
      const { data: inventory } = await supabaseAdmin
        .from("inventory")
        .select("product_id, location_id, quantity")
        .eq("warehouse_id", warehouse_id);

      if (!inventory || inventory.length === 0) {
        res.status(400).json({ error: "El almacen no tiene inventario para contar" });
        return;
      }

      // Crear conteo
      const { data: count, error } = await supabaseAdmin
        .from("stock_counts")
        .insert({ warehouse_id, notes: notes ?? null, created_by: userId })
        .select("*, warehouses(name)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }

      // Crear lineas con cantidad esperada
      const countLines = inventory.map((inv: any) => ({
        count_id: count.id,
        product_id: inv.product_id,
        location_id: inv.location_id,
        expected_quantity: inv.quantity,
      }));

      const { error: linesError } = await supabaseAdmin
        .from("stock_count_lines")
        .insert(countLines);

      if (linesError) { res.status(500).json({ error: linesError.message }); return; }

      const { data: createdLines } = await supabaseAdmin
        .from("stock_count_lines")
        .select("*, products(name, sku), locations(code)")
        .eq("count_id", count.id);

      res.status(201).json({ ...count, lines: createdLines || [] });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Registrar cantidad real de una linea
  static async countLine(req: Request, res: Response): Promise<void> {
    const { id, lineId } = req.params;
    const { actual_quantity } = req.body;

    if (actual_quantity == null || actual_quantity < 0) {
      res.status(400).json({ error: "actual_quantity es obligatorio y debe ser >= 0" });
      return;
    }

    try {
      const { data: count } = await supabaseAdmin
        .from("stock_counts").select("status").eq("id", id).single();

      if (!count) { res.status(404).json({ error: "Conteo no encontrado" }); return; }
      if (count.status === "completed" || count.status === "applied") {
        res.status(400).json({ error: "El conteo ya esta cerrado" });
        return;
      }

      // Traer linea para calcular diferencia
      const { data: existing } = await supabaseAdmin
        .from("stock_count_lines").select("expected_quantity").eq("id", lineId).eq("count_id", id).single();

      if (!existing) { res.status(404).json({ error: "Linea no encontrada" }); return; }

      const difference = actual_quantity - existing.expected_quantity;

      const { data: line, error } = await supabaseAdmin
        .from("stock_count_lines")
        .update({ actual_quantity, difference })
        .eq("id", lineId)
        .eq("count_id", id)
        .select("*, products(name, sku), locations(code)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }

      // Pasar a in_progress si estaba pending
      if (count.status === "pending") {
        await supabaseAdmin.from("stock_counts").update({ status: "in_progress" }).eq("id", id);
      }

      res.json(line);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Completar conteo (marca como completado, no aplica ajustes)
  static async complete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: count } = await supabaseAdmin
        .from("stock_counts").select("status").eq("id", id).single();

      if (!count) { res.status(404).json({ error: "Conteo no encontrado" }); return; }
      if (count.status === "completed" || count.status === "applied") {
        res.status(400).json({ error: "El conteo ya esta cerrado" });
        return;
      }

      const { data: lines } = await supabaseAdmin
        .from("stock_count_lines").select("actual_quantity").eq("count_id", id);

      const pending = (lines || []).filter((l: any) => l.actual_quantity == null);
      if (pending.length > 0) {
        res.status(400).json({ error: `Hay ${pending.length} linea(s) sin contar` });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from("stock_counts")
        .update({ status: "completed", completed_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, warehouses(name)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  // Aplicar ajustes: actualizar inventario segun las diferencias
  static async applyAdjustments(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: count } = await supabaseAdmin
        .from("stock_counts").select("*, warehouses(name)").eq("id", id).single();

      if (!count) { res.status(404).json({ error: "Conteo no encontrado" }); return; }
      if (count.status !== "completed") {
        res.status(400).json({ error: "Solo se pueden aplicar ajustes a conteos completados" });
        return;
      }

      const { data: lines } = await supabaseAdmin
        .from("stock_count_lines").select("*").eq("count_id", id);

      const discrepancies = (lines || []).filter((l: any) => l.difference !== 0);
      const userId = getUserId(req);

      for (const line of discrepancies) {
        // Actualizar inventario
        await supabaseAdmin
          .from("inventory")
          .update({ quantity: line.actual_quantity })
          .eq("product_id", line.product_id)
          .eq("location_id", line.location_id);

        // Registrar movimiento de ajuste
        await MovementsService.log({
          type: "stock_adjusted",
          product_id: line.product_id,
          warehouse_id: count.warehouse_id,
          location_id: line.location_id,
          quantity: line.actual_quantity,
          previous_quantity: line.expected_quantity,
          user_id: userId,
          notes: `Ajuste por conteo ${id}`,
        });
      }

      const { data: updated, error } = await supabaseAdmin
        .from("stock_counts")
        .update({ status: "applied" })
        .eq("id", id)
        .select("*, warehouses(name)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json({ ...updated, adjustments_applied: discrepancies.length });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: count } = await supabaseAdmin
        .from("stock_counts").select("status").eq("id", id).single();

      if (!count) { res.status(404).json({ error: "Conteo no encontrado" }); return; }
      if (count.status === "applied") {
        res.status(400).json({ error: "No se puede eliminar un conteo con ajustes aplicados" });
        return;
      }

      const { error } = await supabaseAdmin.from("stock_counts").delete().eq("id", id);
      if (error) { res.status(500).json({ error: error.message }); return; }
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
