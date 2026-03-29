import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { ExitOrdersController } from "./exit-orders.controller";

const exitOrdersRouter = Router();

exitOrdersRouter.use(authMiddleware);

exitOrdersRouter.get("/", ExitOrdersController.getAll);
exitOrdersRouter.get("/:id", ExitOrdersController.getById);
exitOrdersRouter.post("/", ExitOrdersController.create);
exitOrdersRouter.put("/:id", ExitOrdersController.update);
exitOrdersRouter.delete("/:id", ExitOrdersController.delete);
exitOrdersRouter.patch("/:id/lines/:lineId", ExitOrdersController.pickLine);
exitOrdersRouter.post("/:id/complete", ExitOrdersController.completeOrder);

export { exitOrdersRouter };
