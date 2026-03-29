import request from "supertest";
import { app } from "../../app";

jest.mock("../../shared/middlewares/auth.middleware", () => ({
  authMiddleware: jest.fn((_req: any, _res: any, next: any) => { _req.user = { id: "user-1" }; next(); }),
}));

jest.mock("../movements/movements.service", () => ({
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
  chain.order = jest.fn().mockResolvedValue({ data: [], error: null });
  chain.in = jest.fn().mockResolvedValue({ data: [] });
  return { supabase: {}, supabaseAdmin: { from: jest.fn().mockReturnValue(chain), auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } } }, __chain: chain };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");
const { MovementsService } = require("../movements/movements.service");

describe("StockCounts Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain); chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain); chain.order.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/stock-counts", () => {
    it("debe retornar lista de conteos", async () => {
      chain.order.mockResolvedValue({ data: [{ id: "c-1", status: "pending" }], error: null });
      const res = await request(app).get("/api/stock-counts");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe("POST /api/stock-counts", () => {
    it("debe crear conteo con lineas del inventario", async () => {
      const inventory = [
        { product_id: "p-1", location_id: "l-1", quantity: 50 },
        { product_id: "p-2", location_id: "l-2", quantity: 30 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: inventory }) }) };
        }
        if (table === "stock_count_lines") {
          return {
            insert: jest.fn().mockResolvedValue({ error: null }),
            select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: inventory.map((i, idx) => ({ id: `l-${idx}`, ...i, expected_quantity: i.quantity })) }) }),
          };
        }
        return chain;
      });

      chain.single.mockResolvedValue({ data: { id: "c-new", warehouse_id: "w-1", status: "pending" }, error: null });

      const res = await request(app).post("/api/stock-counts").send({ warehouse_id: "w-1" });
      expect(res.status).toBe(201);
    });

    it("debe retornar 400 sin warehouse_id", async () => {
      const res = await request(app).post("/api/stock-counts").send({});
      expect(res.status).toBe(400);
    });

    it("debe retornar 400 si almacen sin inventario", async () => {
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [] }) }) };
        }
        return chain;
      });

      const res = await request(app).post("/api/stock-counts").send({ warehouse_id: "w-1" });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("inventario");
    });
  });

  describe("PATCH /api/stock-counts/:id/lines/:lineId", () => {
    it("debe registrar cantidad real", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "pending" }, error: null }) // count status
        .mockResolvedValueOnce({ data: { expected_quantity: 50 }, error: null }) // line
        .mockResolvedValueOnce({ data: { id: "l-1", actual_quantity: 48, difference: -2 }, error: null }); // update

      const res = await request(app).patch("/api/stock-counts/c-1/lines/l-1").send({ actual_quantity: 48 });
      expect(res.status).toBe(200);
      expect(res.body.actual_quantity).toBe(48);
    });

    it("debe retornar 400 sin actual_quantity", async () => {
      const res = await request(app).patch("/api/stock-counts/c-1/lines/l-1").send({});
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/stock-counts/:id/complete", () => {
    it("debe completar conteo", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "in_progress" }, error: null })
        .mockResolvedValueOnce({ data: { id: "c-1", status: "completed" }, error: null });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "stock_count_lines") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ actual_quantity: 48 }] }) }) };
        }
        return chain;
      });

      const res = await request(app).post("/api/stock-counts/c-1/complete");
      expect(res.status).toBe(200);
    });

    it("debe retornar 400 si hay lineas sin contar", async () => {
      chain.single.mockResolvedValueOnce({ data: { status: "in_progress" }, error: null });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "stock_count_lines") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ actual_quantity: null }] }) }) };
        }
        return chain;
      });

      const res = await request(app).post("/api/stock-counts/c-1/complete");
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("sin contar");
    });
  });

  describe("POST /api/stock-counts/:id/apply", () => {
    it("debe aplicar ajustes y registrar movimientos", async () => {
      const lines = [
        { product_id: "p-1", location_id: "l-1", expected_quantity: 50, actual_quantity: 48, difference: -2 },
        { product_id: "p-2", location_id: "l-2", expected_quantity: 30, actual_quantity: 30, difference: 0 },
      ];

      chain.single
        .mockResolvedValueOnce({ data: { id: "c-1", warehouse_id: "w-1", status: "completed" }, error: null })
        .mockResolvedValueOnce({ data: { id: "c-1", status: "applied" }, error: null });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "stock_count_lines") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: lines }) }) };
        }
        return chain;
      });

      const res = await request(app).post("/api/stock-counts/c-1/apply");
      expect(res.status).toBe(200);
      expect(res.body.adjustments_applied).toBe(1); // solo p-1 tiene diferencia
      expect(MovementsService.log).toHaveBeenCalledTimes(1);
    });

    it("debe retornar 400 si conteo no esta completado", async () => {
      chain.single.mockResolvedValue({ data: { status: "in_progress" }, error: null });

      const res = await request(app).post("/api/stock-counts/c-1/apply");
      expect(res.status).toBe(400);
    });
  });
});
