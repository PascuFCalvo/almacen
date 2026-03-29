import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";

export class UsersController {
  static async getAll(_req: Request, res: Response): Promise<void> {
    const { data, error } = await supabaseAdmin
      .from("profiles")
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
      .from("profiles")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      res.status(404).json({ error: "Usuario no encontrado" });
      return;
    }

    res.status(200).json(data);
  }

  static async create(req: Request, res: Response): Promise<void> {
    const { email, password, full_name, role, phone } = req.body;

    if (!email || !password || !full_name) {
      res.status(400).json({ error: "email, password y full_name son obligatorios" });
      return;
    }

    const { data: authData, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name },
      });

    if (authError) {
      res.status(409).json({ error: authError.message });
      return;
    }

    if (role || phone) {
      await supabaseAdmin
        .from("profiles")
        .update({ role: role || "almacenero", phone: phone || null })
        .eq("id", authData.user.id);
    }

    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    res.status(201).json(profile);
  }

  static async update(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update(req.body)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async delete(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const { error } = await supabaseAdmin.auth.admin.deleteUser(id as string);

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(204).send();
  }
}
