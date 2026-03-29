import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MovementsService } from "../movements/movements.service";
import { EntryOrder } from "./entry-orders.model";

function getUserId(req: Request): string | null {
return (req as any).user?.id ?? null;
}

export class EntryOrdersController {
static async getAll(req: Request, res: Response): Promise<void> {
try {
const { status } = req.query;

let query = supabaseAdmin
.from("entry_orders")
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
.from("entry_orders")
.select("*")
.eq("id", id)
.single();

if (error) {
res.status(404).json({ error: "Orden no encontrada" });
return;
}

const { data: lines } = await supabaseAdmin
.from("entry_order_lines")
.select("*, products(name, sku)")
.eq("order_id", id);

res.json({ ...data, lines: lines || [] });
} catch {
    res.status(500).json({ error: "Internal server error" });
}
}

static async create(req: Request, res: Response): Promise<void> {
const { supplier_name, notes, expected_date, lines } = req.body;
const userId = getUserId(req);

if (!supplier_name) {
    res.status(400).json({ error: "supplier_name es obligatorio" });
    return;
}

if (!lines || !Array.isArray(lines) || lines.length === 0) {
    res.status(400).json({ error: "Se requiere al menos una linea" });
    return;
}

try {
    const { data: order, error } = await supabaseAdmin
    .from("entry_orders")
    .insert({
        supplier_name,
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

    const orderLines = lines.map((l: { product_id: string; expected_quantity: number }) => ({
    order_id: order.id,
    product_id: l.product_id,
    expected_quantity: l.expected_quantity,
    }));

    const { error: linesError } = await supabaseAdmin
    .from("entry_order_lines")
    .insert(orderLines);

    if (linesError) {
    res.status(500).json({ error: linesError.message });
    return;
    }

    const { data: createdLines } = await supabaseAdmin
    .from("entry_order_lines")
    .select("*, products(name, sku)")
    .eq("order_id", order.id);

    res.status(201).json({ ...order, lines: createdLines || [] });
} catch {
    res.status(500).json({ error: "Internal server error" });
}
}

static async update(req: Request, res: Response): Promise<void> {
const { id } = req.params;
const { supplier_name, notes, expected_date } = req.body;

try {
    const { data: order } = await supabaseAdmin
    .from("entry_orders")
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
    .from("entry_orders")
    .update({ supplier_name, notes, expected_date })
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
    .from("entry_orders")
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
    .from("entry_orders")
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

static async receiveLine(req: Request, res: Response): Promise<void> {
const { id, lineId } = req.params;
const { received_quantity } = req.body;

if (received_quantity == null || received_quantity < 0) {
    res.status(400).json({ error: "received_quantity es obligatorio y debe ser >= 0" });
    return;
}

try {
    // Verificar que la orden existe y no esta completada
    const { data: order } = await supabaseAdmin
    .from("entry_orders")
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

    // Actualizar la linea
    const { data: line, error } = await supabaseAdmin
    .from("entry_order_lines")
    .update({ received_quantity })
    .eq("id", lineId)
    .eq("order_id", id)
    .select("*")
    .single();

    if (error || !line) {
    res.status(404).json({ error: "Linea no encontrada" });
    return;
    }

    // Pasar a "receiving" si estaba en "pending"
    if (order.status === "pending") {
    await supabaseAdmin
        .from("entry_orders")
        .update({ status: "receiving" })
        .eq("id", id);
    }

    res.json(line);
} catch {
    res.status(500).json({ error: "Internal server error" });
}
}

static async completeOrder(req: Request, res: Response): Promise<void> {
const { id } = req.params;
const { warehouse_id, location_id } = req.body;

if (!warehouse_id || !location_id) {
    res.status(400).json({ error: "warehouse_id y location_id son obligatorios" });
    return;
}

try {
    // Traer orden
    const { data: order } = await supabaseAdmin
    .from("entry_orders")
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

    // Traer lineas
    const { data: lines } = await supabaseAdmin
    .from("entry_order_lines")
    .select("*")
    .eq("order_id", id);

    if (!lines || lines.length === 0) {
    res.status(400).json({ error: "La orden no tiene lineas" });
    return;
    }

    // Verificar que todas las lineas tienen received_quantity
    const pendingLines = lines.filter((l) => l.received_quantity == null);
    if (pendingLines.length > 0) {
    res.status(400).json({
        error: `Hay ${pendingLines.length} linea(s) sin cantidad recibida`,
    });
    return;
    }

    // Meter stock en inventario por cada linea
    const userId = getUserId(req);

    for (const line of lines) {
    // Verificar si ya existe inventario en esa ubicacion
    const { data: existing } = await supabaseAdmin
        .from("inventory")
        .select("id, quantity")
        .eq("product_id", line.product_id)
        .eq("location_id", location_id)
        .single();

    if (existing) {
        const newQty = existing.quantity + line.received_quantity;
        await supabaseAdmin
        .from("inventory")
        .update({ quantity: newQty })
        .eq("id", existing.id);
    } else {
        await supabaseAdmin
        .from("inventory")
        .insert({
            product_id: line.product_id,
            location_id,
            warehouse_id,
            quantity: line.received_quantity,
        });
    }

    // Registrar movimiento
    await MovementsService.log({
        type: "stock_entry",
        product_id: line.product_id,
        warehouse_id,
        location_id,
        quantity: line.received_quantity,
        previous_quantity: existing?.quantity ?? 0,
        user_id: userId,
        notes: `Recepcion orden ${id} — proveedor: ${order.supplier_name}`,
    });
    }

    // Determinar status final
    const allMatch = lines.every((l) => l.received_quantity === l.expected_quantity);
    const finalStatus = allMatch ? "completed" : "completed_with_issues";

    const { data: updated, error } = await supabaseAdmin
    .from("entry_orders")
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
