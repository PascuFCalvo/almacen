import { supabase } from "../../config/supabase";
import { CreateProfileDto, UpdateProfileDto } from "./users.model";

const TABLE = "profiles";

export class UsersService {
  static async getById(id: string) {
    return supabase
      .from(TABLE)
      .select("*")
      .eq("id", id)
      .single();
  }

  static async getAll() {
    return supabase
      .from(TABLE)
      .select("*")
      .order("created_at", { ascending: false });
  }

  static async create(id: string, dto: CreateProfileDto) {
    return supabase
      .from(TABLE)
      .insert({ id, ...dto })
      .select("*")
      .single();
  }

  static async update(id: string, dto: UpdateProfileDto) {
    return supabase
      .from(TABLE)
      .update(dto)
      .eq("id", id)
      .select("*")
      .single();
  }

  static async delete(id: string) {
    return supabase
      .from(TABLE)
      .delete()
      .eq("id", id)
      .single();
  }
}
