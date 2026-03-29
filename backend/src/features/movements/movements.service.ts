import { supabaseAdmin } from "../../config/supabase";
import { MovementType } from "./movements.model";

interface LogMovementParams {
  type: MovementType;
  product_id?: string | null;
  warehouse_id?: string | null;
  location_id?: string | null;
  to_warehouse_id?: string | null;
  to_location_id?: string | null;
  quantity?: number | null;
  previous_quantity?: number | null;
  user_id?: string | null;
  notes?: string | null;
  metadata?: Record<string, unknown>;
}

export class MovementsService {
  static async log(params: LogMovementParams) {
    return supabaseAdmin.from("movements").insert({
      type: params.type,
      product_id: params.product_id ?? null,
      warehouse_id: params.warehouse_id ?? null,
      location_id: params.location_id ?? null,
      to_warehouse_id: params.to_warehouse_id ?? null,
      to_location_id: params.to_location_id ?? null,
      quantity: params.quantity ?? null,
      previous_quantity: params.previous_quantity ?? null,
      user_id: params.user_id ?? null,
      notes: params.notes ?? null,
      metadata: params.metadata ?? {},
    });
  }
}
