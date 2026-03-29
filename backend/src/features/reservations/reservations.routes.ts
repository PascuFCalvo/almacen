import { Router } from "express";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";
import { ReservationsController } from "./reservations.controller";

const reservationsRouter = Router();

reservationsRouter.use(authMiddleware);

reservationsRouter.get("/", ReservationsController.getAll);
reservationsRouter.get("/product/:productId", ReservationsController.getProductAvailability);
reservationsRouter.post("/", ReservationsController.create);
reservationsRouter.post("/:id/release", ReservationsController.release);
reservationsRouter.post("/:id/convert", ReservationsController.convert);
reservationsRouter.delete("/:id", ReservationsController.delete);

export { reservationsRouter };
