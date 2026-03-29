import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MovementsService } from "../movements/movements.service";

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? null;
}

export class ExitOrdersController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { status } = req.query;

      let query = supabaseAdmin
        .from("exit_orders")
        .select("*");

      if (status) query = query.eq("status", status as string);

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    try {
      const { data, error } = await supabaseAdmin
        .from("exit_orders")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        res.status(404).json({ error: "Orden no encontrada" });
        return;
      }

      const { data: lines } = await supabaseAdmin
        .from("exit_order_lines")
        .select("*, products(name, sku), locations(code)")
        .eq("order_id", id);

      res.json({ ...data, lines: lines || [] });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { customer_name, notes, expected_date, lines } = req.body;
    const userId = getUserId(req);

    if (!customer_name) {
      res.status(400).json({ error: "customer_name es obligatorio" });
      return;
    }

    if (!lines || !Array.isArray(lines) || lines.length === 0) {
      res.status(400).json({ error: "Se requiere al menos una linea" });
      return;
    }

    try {
      // Verificar stock disponible (descontando reservas activas) para cada linea
      for (const line of lines) {
        const { data: inv } = await supabaseAdmin
          .from("inventory")
          .select("quantity")
          .eq("product_id", line.product_id)
          .eq("location_id", line.location_id)
          .single();

        if (!inv) {
          res.status(400).json({
            error: `No hay stock para producto ${line.product_id} en ubicacion ${line.location_id}`,
          });
          return;
        }

        // Calcular reservas activas del producto
        const { data: activeReservations } = await supabaseAdmin
          .from("stock_reservations")
          .select("quantity")
          .eq("product_id", line.product_id)
          .eq("status", "active");

        const reservedTotal = (activeReservations || []).reduce((sum: number, r: any) => sum + r.quantity, 0);

        // Stock total del producto (todas ubicaciones)
        const { data: allInv } = await supabaseAdmin
          .from("inventory")
          .select("quantity")
          .eq("product_id", line.product_id);

        const totalStock = (allInv || []).reduce((sum: number, e: any) => sum + e.quantity, 0);
        const availableStock = totalStock - reservedTotal;

        if (line.requested_quantity > availableStock) {
          res.status(400).json({
            error: `Stock disponible insuficiente para producto ${line.product_id} (disponible: ${availableStock}, reservado: ${reservedTotal})`,
          });
          return;
        }

        if (inv.quantity < line.requested_quantity) {
          res.status(400).json({
            error: `Stock insuficiente en ubicacion para producto ${line.product_id} (en ubicacion: ${inv.quantity})`,
          });
          return;
        }
      }

      const { data: order, error } = await supabaseAdmin
        .from("exit_orders")
        .insert({
          customer_name,
          notes: notes ?? null,
          expected_date: expected_date ?? null,
          created_by: userId,
        })
        .select("*")
        .single();

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      const orderLines = lines.map((l: { product_id: string; warehouse_id: string; location_id: string; requested_quantity: number }) => ({
        order_id: order.id,
        product_id: l.product_id,
        warehouse_id: l.warehouse_id,
        location_id: l.location_id,
        requested_quantity: l.requested_quantity,
      }));

      const { error: linesError } = await supabaseAdmin
        .from("exit_order_lines")
        .insert(orderLines);

      if (linesError) {
        res.status(500).json({ error: linesError.message });
        return;
      }

      const { data: createdLines } = await supabaseAdmin
        .from("exit_order_lines")
        .select("*, products(name, sku), locations(code)")
        .eq("order_id", order.id);

      res.status(201).json({ ...order, lines: createdLines || [] });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { customer_name, notes, expected_date } = req.body;

    try {
      const { data: order } = await supabaseAdmin
        .from("exit_orders")
        .select("status")
        .eq("id", id)
        .single();

      if (!order) {
        res.status(404).json({ error: "Orden no encontrada" });
        return;
      }

      if (order.status !== "pending") {
        res.status(400).json({ error: "Solo se pueden editar ordenes pendientes" });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from("exit_orders")
        .update({ customer_name, notes, expected_date })
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: order } = await supabaseAdmin
        .from("exit_orders")
        .select("status")
        .eq("id", id)
        .single();

      if (!order) {
        res.status(404).json({ error: "Orden no encontrada" });
        return;
      }

      if (order.status !== "pending") {
        res.status(400).json({ error: "Solo se pueden eliminar ordenes pendientes" });
        return;
      }

      const { error } = await supabaseAdmin
        .from("exit_orders")
        .delete()
        .eq("id", id);

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async pickLine(req: Request, res: Response): Promise<void> {
    const { id, lineId } = req.params;
    const { picked_quantity } = req.body;

    if (picked_quantity == null || picked_quantity < 0) {
      res.status(400).json({ error: "picked_quantity es obligatorio y debe ser >= 0" });
      return;
    }

    try {
      const { data: order } = await supabaseAdmin
        .from("exit_orders")
        .select("status")
        .eq("id", id)
        .single();

      if (!order) {
        res.status(404).json({ error: "Orden no encontrada" });
        return;
      }

      if (order.status === "completed" || order.status === "completed_with_issues") {
        res.status(400).json({ error: "La orden ya esta completada" });
        return;
      }

      const { data: line, error } = await supabaseAdmin
        .from("exit_order_lines")
        .update({ picked_quantity })
        .eq("id", lineId)
        .eq("order_id", id)
        .select("*")
        .single();

      if (error || !line) {
        res.status(404).json({ error: "Linea no encontrada" });
        return;
      }

      if (order.status === "pending") {
        await supabaseAdmin
          .from("exit_orders")
          .update({ status: "picking" })
          .eq("id", id);
      }

      res.json(line);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async completeOrder(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: order } = await supabaseAdmin
        .from("exit_orders")
        .select("*")
        .eq("id", id)
        .single();

      if (!order) {
        res.status(404).json({ error: "Orden no encontrada" });
        return;
      }

      if (order.status === "completed" || order.status === "completed_with_issues") {
        res.status(400).json({ error: "La orden ya esta completada" });
        return;
      }

      const { data: lines } = await supabaseAdmin
        .from("exit_order_lines")
        .select("*")
        .eq("order_id", id);

      if (!lines || lines.length === 0) {
        res.status(400).json({ error: "La orden no tiene lineas" });
        return;
      }

      const pendingLines = lines.filter((l) => l.picked_quantity == null);
      if (pendingLines.length > 0) {
        res.status(400).json({
          error: `Hay ${pendingLines.length} linea(s) sin cantidad preparada`,
        });
        return;
      }

      const userId = getUserId(req);

      for (const line of lines) {
        // Descontar stock del inventario
        const { data: existing } = await supabaseAdmin
          .from("inventory")
          .select("id, quantity")
          .eq("product_id", line.product_id)
          .eq("location_id", line.location_id)
          .single();

        if (!existing || existing.quantity < line.picked_quantity) {
          res.status(400).json({
            error: `Stock insuficiente para producto ${line.product_id} en ubicacion ${line.location_id}`,
          });
          return;
        }

        const newQty = existing.quantity - line.picked_quantity;
        await supabaseAdmin
          .from("inventory")
          .update({ quantity: newQty })
          .eq("id", existing.id);

        await MovementsService.log({
          type: "stock_exit",
          product_id: line.product_id,
          warehouse_id: line.warehouse_id,
          location_id: line.location_id,
          quantity: line.picked_quantity,
          previous_quantity: existing.quantity,
          user_id: userId,
          notes: `Expedicion orden ${id} — cliente: ${order.customer_name}`,
        });
      }

      const allMatch = lines.every((l) => l.picked_quantity === l.requested_quantity);
      const finalStatus = allMatch ? "completed" : "completed_with_issues";

      const { data: updated, error } = await supabaseAdmin
        .from("exit_orders")
        .update({ status: finalStatus })
        .eq("id", id)
        .select("*")
        .single();

      if (error) {
        res.status(500).json({ error: error.message });
        return;
      }

      res.json({ ...updated, lines });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
