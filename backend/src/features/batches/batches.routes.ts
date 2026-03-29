import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { BatchesController } from "./batches.controller";

const batchesRouter = Router();

batchesRouter.use(authMiddleware);

batchesRouter.get("/", BatchesController.getAll);
batchesRouter.get("/expiry-alerts", BatchesController.expiryAlerts);
batchesRouter.post("/", BatchesController.create);
batchesRouter.put("/:id", BatchesController.update);
batchesRouter.delete("/:id", BatchesController.delete);

export { batchesRouter };
