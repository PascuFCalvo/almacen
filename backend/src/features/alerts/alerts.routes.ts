import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { AlertsController } from "./alerts.controller";

const alertsRouter = Router();

alertsRouter.use(authMiddleware);

alertsRouter.get("/", AlertsController.getAll);

export { alertsRouter };
