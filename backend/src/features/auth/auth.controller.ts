import { Request, Response } from "express";
import { AuthService } from "./auth.service";

export class AuthController {
  static async register(req: Request, res: Response): Promise<void> {
    const { email, password, full_name } = req.body;

    if (!email || !password || !full_name) {
      res.status(400).json({ error: "email, password y full_name son obligatorios" });
      return;
    }

    const { data, error } = await AuthService.register({ email, password, full_name });

    if (error) {
      res.status(409).json({ error: error.message });
      return;
    }

    res.status(201).json({
      user: {
        id: data.user?.id,
        email: data.user?.email,
      },
      token: data.session?.access_token ?? null,
    });
  }

  static async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ error: "email y password son obligatorios" });
      return;
    }

    const { data, error } = await AuthService.login({ email, password });

    if (error) {
      res.status(401).json({ error: "Credenciales invalidas" });
      return;
    }

    res.status(200).json({
      user: {
        id: data.user?.id,
        email: data.user?.email,
      },
      token: data.session?.access_token ?? null,
    });
  }

  static async logout(_req: Request, res: Response): Promise<void> {
    const { error } = await AuthService.logout();

    if (error) {
      res.status(500).json({ error: error.message });
      return;
    }

    res.status(200).json({ message: "Sesion cerrada" });
  }
}
