import { Request, Response } from "express";
import { supabaseAdmin } from "../../config/supabase";
import { MemberRole } from "./warehouses.model";

const VALID_ROLES: MemberRole[] = ["manager", "operario"];

export class WarehouseMembersController {
  static async getMembers(req: Request, res: Response): Promise<void> {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from("warehouse_members")
      .select("*, profiles(full_name, email, role)")
      .eq("warehouse_id", id)
      .order("assigned_at", { ascending: true });

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async addMember(req: Request, res: Response): Promise<void> {
    const { id } = req.params;
    const { user_id, role } = req.body;

    if (!user_id) {
      res.status(400).json({ error: "user_id es obligatorio" });
      return;
    }

    const memberRole = role || "operario";

    const { data, error } = await supabaseAdmin
      .from("warehouse_members")
      .insert({ warehouse_id: id, user_id, role: memberRole })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        res.status(409).json({ error: "El usuario ya esta asignado a este almacen" });
        return;
      }
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(201).json(data);
  }

  static async updateMember(req: Request, res: Response): Promise<void> {
    const { id, userId } = req.params;
    const { role } = req.body;

    if (!role || !VALID_ROLES.includes(role)) {
      res.status(400).json({ error: `Rol invalido. Opciones: ${VALID_ROLES.join(", ")}` });
      return;
    }

    const { data, error } = await supabaseAdmin
      .from("warehouse_members")
      .update({ role })
      .eq("warehouse_id", id)
      .eq("user_id", userId)
      .select("*")
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json(data);
  }

  static async removeMember(req: Request, res: Response): Promise<void> {
    const { id, userId } = req.params;

    const { error } = await supabaseAdmin
      .from("warehouse_members")
      .delete()
      .eq("warehouse_id", id)
      .eq("user_id", userId)
      .single();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(204).send();
  }
}
