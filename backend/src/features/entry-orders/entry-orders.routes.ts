import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { EntryOrdersController } from "./entry-orders.controller";

const entryOrdersRouter = Router();

entryOrdersRouter.use(authMiddleware);

entryOrdersRouter.get("/", EntryOrdersController.getAll);
entryOrdersRouter.get("/:id", EntryOrdersController.getById);
entryOrdersRouter.post("/", EntryOrdersController.create);
entryOrdersRouter.put("/:id", EntryOrdersController.update);
entryOrdersRouter.delete("/:id", EntryOrdersController.delete);
entryOrdersRouter.patch("/:id/lines/:lineId", EntryOrdersController.receiveLine);
entryOrdersRouter.post("/:id/complete", EntryOrdersController.completeOrder);

export { entryOrdersRouter };
