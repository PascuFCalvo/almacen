import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";

export class CategoriesController {
  static async getAll(_req: Request, res: Response): Promise<void> {
    const { data, error } = await supabaseAdmin
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) { res.status(500).json({ error: error.message }); return; }
    res.status(200).json(data);
  }

  static async getById(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("categories").select("*").eq("id", id).single();

    if (error) { res.status(404).json({ error: "Categoria no encontrada" }); return; }
    res.status(200).json(data);
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { name, description } = req.body;
    if (!name) { res.status(400).json({ error: "name es obligatorio" }); return; }

    const { data, error } = await supabaseAdmin
      .from("categories").insert({ name, description: description || null }).select("*").single();

    if (error) { res.status(409).json({ error: error.message }); return; }
    res.status(201).json(data);
  }

  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("categories").update(req.body).eq("id", id).select("*").single();

    if (error) { res.status(500).json({ error: error.message }); return; }
    res.status(200).json(data);
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { error } = await supabaseAdmin.from("categories").delete().eq("id", id).single();

    if (error) { res.status(500).json({ error: error.message }); return; }
    res.status(204).send();
  }
}
