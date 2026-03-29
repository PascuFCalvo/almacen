import { Request, Response, NextFunction } from "express";
import { AuthService } from "../../features/auth/auth.service";

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Token no proporcionado" });
    return;
  }

  const token = authHeader.split(" ")[1];
  const { data, error } = await AuthService.getUser(token);

  if (error || !data.user) {
    res.status(401).json({ error: "Token invalido o expirado" });
    return;
  }

  (req as any).user = data.user;
  next();
}
