import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { StockCountsController } from "./stock-counts.controller";

const stockCountsRouter = Router();

stockCountsRouter.use(authMiddleware);

stockCountsRouter.get("/", StockCountsController.getAll);
stockCountsRouter.get("/:id", StockCountsController.getById);
stockCountsRouter.post("/", StockCountsController.create);
stockCountsRouter.patch("/:id/lines/:lineId", StockCountsController.countLine);
stockCountsRouter.post("/:id/complete", StockCountsController.complete);
stockCountsRouter.post("/:id/apply", StockCountsController.applyAdjustments);
stockCountsRouter.delete("/:id", StockCountsController.delete);

export { stockCountsRouter };
