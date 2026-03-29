import express from "express";
import cors from "cors";
import { healthRouter } from "./features/health/health.routes";
import { authRouter } from "./features/auth/auth.routes";
import { usersRouter } from "./features/users/users.routes";
import { warehousesRouter } from "./features/warehouses/warehouses.routes";
import { categoriesRouter } from "./features/categories/categories.routes";
import { productsRouter } from "./features/products/products.routes";
import { movementsRouter } from "./features/movements/movements.routes";
import { entryOrdersRouter } from "./features/entry-orders/entry-orders.routes";
import { exitOrdersRouter } from "./features/exit-orders/exit-orders.routes";
import { alertsRouter } from "./features/alerts/alerts.routes";
import { stockCountsRouter } from "./features/stock-counts/stock-counts.routes";
import { reservationsRouter } from "./features/reservations/reservations.routes";
import { batchesRouter } from "./features/batches/batches.routes";
import { serialNumbersRouter } from "./features/serial-numbers/serial-numbers.routes";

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
app.use("/api/entry-orders", entryOrdersRouter);
app.use("/api/exit-orders", exitOrdersRouter);
app.use("/api/alerts", alertsRouter);
app.use("/api/stock-counts", stockCountsRouter);
app.use("/api/reservations", reservationsRouter);
app.use("/api/batches", batchesRouter);
app.use("/api/serial-numbers", serialNumbersRouter);

export { app };
