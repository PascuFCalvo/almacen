import { Router } from "express";
import { MovementsController } from "./movements.controller";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";

const movementsRouter = Router();
movementsRouter.use(authMiddleware);

movementsRouter.get("/", MovementsController.getAll);
movementsRouter.post("/entry", MovementsController.stockEntry);
movementsRouter.post("/exit", MovementsController.stockExit);
movementsRouter.post("/move", MovementsController.moveStock);

export { movementsRouter };
