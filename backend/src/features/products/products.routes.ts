import { Router } from "express";
import { ProductsController } from "./products.controller";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";

const productsRouter = Router();
productsRouter.use(authMiddleware);

// Products CRUD
productsRouter.get("/", ProductsController.getAll);
productsRouter.get("/:id", ProductsController.getById);
productsRouter.post("/", ProductsController.create);
productsRouter.put("/:id", ProductsController.update);
productsRouter.delete("/:id", ProductsController.delete);

// Timeline & suggestions
productsRouter.get("/:id/timeline", ProductsController.getTimeline);
productsRouter.get("/:id/suggest-location", ProductsController.suggestLocation);

// Inventory (product <-> location)
productsRouter.get("/:id/inventory", ProductsController.getInventory);
productsRouter.post("/:id/inventory", ProductsController.addToLocation);
productsRouter.put("/:id/inventory/:inventoryId", ProductsController.updateQuantity);
productsRouter.delete("/:id/inventory/:inventoryId", ProductsController.removeFromLocation);

export { productsRouter };
