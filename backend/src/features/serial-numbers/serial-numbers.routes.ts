import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { SerialNumbersController } from "./serial-numbers.controller";

const serialNumbersRouter = Router();

serialNumbersRouter.use(authMiddleware);

serialNumbersRouter.get("/", SerialNumbersController.getAll);
serialNumbersRouter.get("/lookup/:serial", SerialNumbersController.getBySerial);
serialNumbersRouter.post("/", SerialNumbersController.create);
serialNumbersRouter.patch("/:id", SerialNumbersController.updateStatus);
serialNumbersRouter.delete("/:id", SerialNumbersController.delete);

export { serialNumbersRouter };
