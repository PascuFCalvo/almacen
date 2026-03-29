import { Request, Response } from "express";
import { supabase } from "../../config/supabase";

export class HealthController {
  static check(_req: Request, res: Response): void {
    res.status(200).json({
      status: "ok",
      timestamp: new Date().toISOString(),
    });
  }

  static async checkDb(_req: Request, res: Response): Promise<void> {
    try {
      const { error } = await supabase.auth.getSession();

      if (error) {
        res.status(503).json({
          status: "error",
          database: "disconnected",
          error: error.message,
        });
        return;
      }

      res.status(200).json({
        status: "ok",
        database: "connected",
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({
        status: "error",
        database: "disconnected",
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }
}
