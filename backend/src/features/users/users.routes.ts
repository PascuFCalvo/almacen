import { Router } from "express";
import { UsersController } from "./users.controller";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";

const usersRouter = Router();

usersRouter.use(authMiddleware);

usersRouter.get("/", UsersController.getAll);
usersRouter.get("/:id", UsersController.getById);
usersRouter.post("/", UsersController.create);
usersRouter.put("/:id", UsersController.update);
usersRouter.delete("/:id", UsersController.delete);

export { usersRouter };
