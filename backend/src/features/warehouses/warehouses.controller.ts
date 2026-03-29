import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { WarehouseLayout, generateLocations } from "./warehouses.model";

const VALID_LAYOUTS: WarehouseLayout[] = ["aisles", "zones", "grid", "blocks"];

export class WarehousesController {
  static async getAll(_req: Request, res: Response): Promise<void> {
    const { data, error } = await supabaseAdmin
      .from("warehouses")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("warehouses")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      res.status(404).json({ error: "Almacen no encontrado" });
      return;
    }

    res.status(200).json(data);
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { name, layout, config } = req.body;

    if (!name || !layout || !config) {
      res.status(400).json({ error: "name, layout y config son obligatorios" });
      return;
    }

    if (!VALID_LAYOUTS.includes(layout)) {
      res.status(400).json({ error: `Layout invalido. Opciones: ${VALID_LAYOUTS.join(", ")}` });
      return;
    }

    const { data: warehouse, error: whError } = await supabaseAdmin
      .from("warehouses")
      .insert({ name, layout, config })
      .select("*")
      .single();

    if (whError) {
      res.status(500).json({ error: whError.message });
      return;
    }

    const locations = generateLocations(layout, config);
    const locationRows = locations.map((loc) => ({
      warehouse_id: warehouse.id,
      code: loc.code,
      label: loc.label,
      occupied: false,
    }));

    if (locationRows.length > 0) {
      await supabaseAdmin.from("locations").insert(locationRows).select();
    }

    res.status(201).json({
      warehouse,
      locations_created: locationRows.length,
    });
  }

  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { name } = req.body;

    const { data, error } = await supabaseAdmin
      .from("warehouses")
      .update({ name })
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async reconfigure(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { config, layout } = req.body;

    if (!config || !layout || !VALID_LAYOUTS.includes(layout)) {
      res.status(400).json({ error: "config y layout son obligatorios" });
      return;
    }

    // 1. Obtener ubicaciones actuales
    const { data: oldLocations } = await supabaseAdmin
      .from("locations")
      .select("code, occupied")
      .eq("warehouse_id", id)
      .order("code");

    const occupiedCodes = new Set(
      (oldLocations || []).filter((l: any) => l.occupied).map((l: any) => l.code)
    );

    // 2. Eliminar ubicaciones antiguas
    await supabaseAdmin
      .from("locations")
      .delete()
      .eq("warehouse_id", id);

    // 3. Actualizar config del almacen
    await supabaseAdmin
      .from("warehouses")
      .update({ config, layout })
      .eq("id", id)
      .select("*")
      .single();

    // 4. Generar nuevas ubicaciones preservando occupied
    const newLocations = generateLocations(layout, config);
    const locationRows = newLocations.map((loc) => ({
      warehouse_id: id,
      code: loc.code,
      label: loc.label,
      occupied: occupiedCodes.has(loc.code),
    }));

    if (locationRows.length > 0) {
      await supabaseAdmin.from("locations").insert(locationRows).select();
    }

    // 5. Calcular preservadas y perdidas
    const newCodes = new Set(newLocations.map((l) => l.code));
    const preserved = [...occupiedCodes].filter((c) => newCodes.has(c));
    const lost = [...occupiedCodes].filter((c) => !newCodes.has(c));

    res.status(200).json({
      locations_created: locationRows.length,
      preserved: preserved.length,
      lost_codes: lost,
      lost: lost.length,
    });
  }

  static async getLocations(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("locations")
      .select("*")
      .eq("warehouse_id", id)
      .order("code", { ascending: true });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    // Las locations se eliminan por CASCADE
    const { error } = await supabaseAdmin
      .from("warehouses")
      .delete()
      .eq("id", id)
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(204).send();
  }
}
