import { Router } from "express";
import { CategoriesController } from "./categories.controller";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";

const categoriesRouter = Router();
categoriesRouter.use(authMiddleware);

categoriesRouter.get("/", CategoriesController.getAll);
categoriesRouter.get("/:id", CategoriesController.getById);
categoriesRouter.post("/", CategoriesController.create);
categoriesRouter.put("/:id", CategoriesController.update);
categoriesRouter.delete("/:id", CategoriesController.delete);

export { categoriesRouter };
