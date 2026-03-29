import express from "express";
import cors from "cors";
import { healthRouter } from "./features/health/health.routes";
import { authRouter } from "./features/auth/auth.routes";
import { usersRouter } from "./features/users/users.routes";
import { warehousesRouter } from "./features/warehouses/warehouses.routes";
import { categoriesRouter } from "./features/categories/categories.routes";
import { productsRouter } from "./features/products/products.routes";
import { movementsRouter } from "./features/movements/movements.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/warehouses", warehousesRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/products", productsRouter);
app.use("/api/movements", movementsRouter);

export { app };
