import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";

function getUserId(req: Request): string | null {
  return (req as any).user?.id ?? null;
}

export class ReservationsController {
  static async getAll(req: Request, res: Response): Promise<void> {
    try {
      const { status, product_id } = req.query;

      let query = supabaseAdmin.from("stock_reservations").select("*, products(name, sku)");
      if (status) query = query.eq("status", status as string);
      if (product_id) query = query.eq("product_id", product_id as string);

      const { data, error } = await query.order("created_at", { ascending: false });

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async getProductAvailability(req: Request, res: Response): Promise<void> {
    const { productId } = req.params;

    try {
      // Stock total
      const { data: inventory } = await supabaseAdmin
        .from("inventory").select("quantity").eq("product_id", productId);

      const totalStock = (inventory || []).reduce((sum: number, e: any) => sum + e.quantity, 0);

      // Reservas activas
      const { data: reservations } = await supabaseAdmin
        .from("stock_reservations")
        .select("quantity")
        .eq("product_id", productId)
        .eq("status", "active");

      const reservedStock = (reservations || []).reduce((sum: number, r: any) => sum + r.quantity, 0);

      res.json({
        total_stock: totalStock,
        reserved_stock: reservedStock,
        available_stock: totalStock - reservedStock,
      });
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { product_id, quantity, reason } = req.body;
    const userId = getUserId(req);

    if (!product_id || !quantity || !reason) {
      res.status(400).json({ error: "product_id, quantity y reason son obligatorios" });
      return;
    }

    try {
      // Verificar stock disponible
      const { data: inventory } = await supabaseAdmin
        .from("inventory").select("quantity").eq("product_id", product_id);

      const totalStock = (inventory || []).reduce((sum: number, e: any) => sum + e.quantity, 0);

      const { data: activeReservations } = await supabaseAdmin
        .from("stock_reservations")
        .select("quantity")
        .eq("product_id", product_id)
        .eq("status", "active");

      const reservedStock = (activeReservations || []).reduce((sum: number, r: any) => sum + r.quantity, 0);
      const available = totalStock - reservedStock;

      if (quantity > available) {
        res.status(400).json({ error: `Stock disponible insuficiente (disponible: ${available})` });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from("stock_reservations")
        .insert({ product_id, quantity, reason, created_by: userId })
        .select("*, products(name, sku)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.status(201).json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async release(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: reservation } = await supabaseAdmin
        .from("stock_reservations").select("status").eq("id", id).single();

      if (!reservation) { res.status(404).json({ error: "Reserva no encontrada" }); return; }
      if (reservation.status !== "active") {
        res.status(400).json({ error: "Solo se pueden liberar reservas activas" });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from("stock_reservations")
        .update({ status: "released", released_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, products(name, sku)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async convert(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: reservation } = await supabaseAdmin
        .from("stock_reservations").select("status").eq("id", id).single();

      if (!reservation) { res.status(404).json({ error: "Reserva no encontrada" }); return; }
      if (reservation.status !== "active") {
        res.status(400).json({ error: "Solo se pueden convertir reservas activas" });
        return;
      }

      const { data, error } = await supabaseAdmin
        .from("stock_reservations")
        .update({ status: "converted", released_at: new Date().toISOString() })
        .eq("id", id)
        .select("*, products(name, sku)")
        .single();

      if (error) { res.status(500).json({ error: error.message }); return; }
      res.json(data);
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    try {
      const { data: reservation } = await supabaseAdmin
        .from("stock_reservations").select("status").eq("id", id).single();

      if (!reservation) { res.status(404).json({ error: "Reserva no encontrada" }); return; }
      if (reservation.status !== "active") {
        res.status(400).json({ error: "Solo se pueden eliminar reservas activas" });
        return;
      }

      const { error } = await supabaseAdmin.from("stock_reservations").delete().eq("id", id);
      if (error) { res.status(500).json({ error: error.message }); return; }
      res.status(204).send();
    } catch {
      res.status(500).json({ error: "Internal server error" });
    }
  }
}
