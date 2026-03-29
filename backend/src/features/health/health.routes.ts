import { Router } from "express";
import { HealthController } from "./health.controller";

const healthRouter = Router();

healthRouter.get("/", HealthController.check);
healthRouter.get("/db", HealthController.checkDb);

export { healthRouter };
