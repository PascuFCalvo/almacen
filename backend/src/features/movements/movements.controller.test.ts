import request from "supertest";
import { app } from "../../app";

jest.mock("../../shared/middlewares/auth.middleware", () => ({
  authMiddleware: jest.fn((_req: any, _res: any, next: any) => next()),
}));

// Mock MovementsService.log to avoid chained supabase calls in tests
jest.mock("./movements.service", () => ({
  MovementsService: { log: jest.fn().mockResolvedValue({ error: null }) },
}));

jest.mock("../../config/supabase", () => {
  const chain: Record<string, jest.Mock> = {};
  chain.select = jest.fn().mockReturnValue(chain);
  chain.insert = jest.fn().mockReturnValue(chain);
  chain.update = jest.fn().mockReturnValue(chain);
  chain.delete = jest.fn().mockReturnValue(chain);
  chain.eq = jest.fn().mockReturnValue(chain);
  chain.single = jest.fn().mockResolvedValue({ data: null, error: null });
  chain.order = jest.fn().mockReturnValue(chain);
  chain.limit = jest.fn().mockResolvedValue({ data: [], error: null });
  chain.in = jest.fn().mockResolvedValue({ data: [] });
  return { supabase: {}, supabaseAdmin: { from: jest.fn().mockReturnValue(chain), auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } } }, __chain: chain };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");
const { MovementsService } = require("./movements.service");

describe("Movements Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain); chain.update.mockReturnValue(chain);
    chain.delete.mockReturnValue(chain); chain.eq.mockReturnValue(chain); chain.order.mockReturnValue(chain);
    chain.single.mockResolvedValue({ data: null, error: null });
    chain.limit.mockResolvedValue({ data: [], error: null });
    chain.in.mockResolvedValue({ data: [] });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/movements", () => {
    it("debe retornar lista de movimientos", async () => {
      chain.limit.mockResolvedValue({ data: [{ id: "m-1", type: "product_created" }, { id: "m-2", type: "stock_assigned" }], error: null });
      const res = await request(app).get("/api/movements");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it("debe filtrar por product_id", async () => {
      chain.limit.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/movements?product_id=p-1");
      expect(chain.eq).toHaveBeenCalledWith("product_id", "p-1");
    });

    it("debe filtrar por type", async () => {
      chain.limit.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/movements?type=stock_entry");
      expect(chain.eq).toHaveBeenCalledWith("type", "stock_entry");
    });
  });

  describe("POST /api/movements/entry", () => {
    it("debe registrar una entrada sumando a inventario existente", async () => {
      chain.single.mockResolvedValue({ data: { id: "i-1", quantity: 50 }, error: null });

      const res = await request(app).post("/api/movements/entry").send({
        product_id: "p-1", warehouse_id: "w-1", location_id: "l-1", quantity: 20, notes: "Proveedor X",
      });

      expect(res.status).toBe(201);
      expect(res.body.quantity).toBe(20);
      expect(MovementsService.log).toHaveBeenCalledWith(expect.objectContaining({ type: "stock_entry", quantity: 20 }));
    });

    it("debe retornar 400 si faltan campos", async () => {
      const res = await request(app).post("/api/movements/entry").send({ product_id: "p-1" });
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/movements/exit", () => {
    it("debe registrar una salida de stock", async () => {
      chain.single.mockResolvedValue({ data: { id: "i-1", quantity: 50 }, error: null });

      const res = await request(app).post("/api/movements/exit").send({
        product_id: "p-1", warehouse_id: "w-1", location_id: "l-1", quantity: 10, notes: "Pedido #123",
      });

      expect(res.status).toBe(200);
      expect(res.body.remaining).toBe(40);
      expect(MovementsService.log).toHaveBeenCalledWith(expect.objectContaining({ type: "stock_exit", quantity: 10, previous_quantity: 50 }));
    });

    it("debe retornar 400 si stock insuficiente", async () => {
      chain.single.mockResolvedValue({ data: { id: "i-1", quantity: 5 }, error: null });

      const res = await request(app).post("/api/movements/exit").send({
        product_id: "p-1", warehouse_id: "w-1", location_id: "l-1", quantity: 10,
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("insuficiente");
    });

    it("debe retornar 400 si no hay inventario", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "not found" } });

      const res = await request(app).post("/api/movements/exit").send({
        product_id: "p-1", warehouse_id: "w-1", location_id: "l-1", quantity: 10,
      });

      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/movements/move", () => {
    it("debe mover stock entre ubicaciones", async () => {
      // First call: from entry, second call: to entry
      chain.single
        .mockResolvedValueOnce({ data: { id: "i-from", quantity: 30 }, error: null })
        .mockResolvedValueOnce({ data: { id: "i-to", quantity: 10 }, error: null });

      const res = await request(app).post("/api/movements/move").send({
        product_id: "p-1",
        from_warehouse_id: "w-1", from_location_id: "l-1",
        to_warehouse_id: "w-1", to_location_id: "l-2",
        quantity: 15,
      });

      expect(res.status).toBe(200);
      expect(res.body.from_remaining).toBe(15);
      expect(MovementsService.log).toHaveBeenCalledWith(expect.objectContaining({ type: "stock_moved", quantity: 15 }));
    });

    it("debe retornar 400 si stock insuficiente en origen", async () => {
      chain.single.mockResolvedValueOnce({ data: { id: "i-from", quantity: 5 }, error: null });

      const res = await request(app).post("/api/movements/move").send({
        product_id: "p-1",
        from_warehouse_id: "w-1", from_location_id: "l-1",
        to_warehouse_id: "w-2", to_location_id: "l-5",
        quantity: 10,
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("insuficiente");
    });

    it("debe retornar 400 si faltan campos", async () => {
      const res = await request(app).post("/api/movements/move").send({ product_id: "p-1" });
      expect(res.status).toBe(400);
    });
  });
});
