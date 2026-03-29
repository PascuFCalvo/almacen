import { Router } from "express";
import { WarehousesController } from "./warehouses.controller";
import { WarehouseMembersController } from "./warehouses.members.controller";
import { authMiddleware } from "../../shared/middlewares/auth.middleware";

const warehousesRouter = Router();

warehousesRouter.use(authMiddleware);

// Warehouses CRUD
warehousesRouter.get("/", WarehousesController.getAll);
warehousesRouter.get("/:id", WarehousesController.getById);
warehousesRouter.post("/", WarehousesController.create);
warehousesRouter.put("/:id", WarehousesController.update);
warehousesRouter.post("/:id/reconfigure", WarehousesController.reconfigure);
warehousesRouter.get("/:id/locations", WarehousesController.getLocations);
warehousesRouter.delete("/:id", WarehousesController.delete);

// Members
warehousesRouter.get("/:id/members", WarehouseMembersController.getMembers);
warehousesRouter.post("/:id/members", WarehouseMembersController.addMember);
warehousesRouter.put("/:id/members/:userId", WarehouseMembersController.updateMember);
warehousesRouter.delete("/:id/members/:userId", WarehouseMembersController.removeMember);

export { warehousesRouter };
