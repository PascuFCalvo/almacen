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
  chain.select = jest.fn().mockReturnValue(chain); chain.insert = jest.fn().mockReturnValue(chain);
  chain.update = jest.fn().mockReturnValue(chain); chain.delete = jest.fn().mockReturnValue(chain);
  chain.eq = jest.fn().mockReturnValue(chain); chain.single = jest.fn().mockResolvedValue({ data: null, error: null });
  chain.order = jest.fn().mockResolvedValue({ data: [], error: null });
  chain.in = jest.fn().mockResolvedValue({ data: [] }); chain.not = jest.fn().mockReturnValue(chain);
  chain.lte = jest.fn().mockReturnValue(chain); chain.limit = jest.fn().mockResolvedValue({ data: [], error: null });
  chain.ilike = jest.fn().mockReturnValue(chain);
  return { supabase: {}, supabaseAdmin: { from: jest.fn().mockReturnValue(chain), auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } } }, __chain: chain };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");

describe("Batches Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain); chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain); chain.order.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    chain.in.mockResolvedValue({ data: [] }); chain.not.mockReturnValue(chain);
    chain.lte.mockReturnValue(chain);
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/batches", () => {
    it("debe retornar lista de lotes", async () => {
      chain.order.mockResolvedValue({ data: [{ id: "b-1", batch_number: "LOT-001" }], error: null });
      const res = await request(app).get("/api/batches");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe("POST /api/batches", () => {
    it("debe crear lote", async () => {
      chain.single.mockResolvedValue({ data: { id: "b-new", batch_number: "LOT-001", product_id: "p-1" }, error: null });

      const res = await request(app).post("/api/batches").send({
        product_id: "p-1", batch_number: "LOT-001", expiry_date: "2026-12-31",
      });
      expect(res.status).toBe(201);
      expect(res.body.batch_number).toBe("LOT-001");
    });

    it("debe retornar 400 sin campos obligatorios", async () => {
      const res = await request(app).post("/api/batches").send({ product_id: "p-1" });
      expect(res.status).toBe(400);
    });

    it("debe retornar 409 si lote duplicado", async () => {
      chain.single.mockResolvedValue({ data: null, error: { code: "23505", message: "duplicate" } });

      const res = await request(app).post("/api/batches").send({
        product_id: "p-1", batch_number: "LOT-001",
      });
      expect(res.status).toBe(409);
    });
  });

  describe("GET /api/batches/expiry-alerts", () => {
    it("debe retornar alertas de caducidad", async () => {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 5);

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "batches") {
          return {
            select: jest.fn().mockReturnValue({
              not: jest.fn().mockReturnValue({
                lte: jest.fn().mockReturnValue({
                  order: jest.fn().mockResolvedValue({
                    data: [{ id: "b-1", batch_number: "LOT-001", product_id: "p-1", expiry_date: tomorrow.toISOString().split("T")[0], products: { name: "Prod", sku: "SKU-1" } }],
                    error: null,
                  }),
                }),
              }),
            }),
          };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ in: jest.fn().mockResolvedValue({ data: [{ batch_id: "b-1", quantity: 50 }] }) }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/batches/expiry-alerts?days=30");
      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
      expect(res.body.alerts[0].batch_number).toBe("LOT-001");
      expect(res.body.alerts[0].days_remaining).toBeGreaterThan(0);
    });
  });

  describe("DELETE /api/batches/:id", () => {
    it("debe eliminar lote", async () => {
      chain.eq.mockResolvedValue({ error: null });
      const res = await request(app).delete("/api/batches/b-1");
      expect(res.status).toBe(204);
    });
  });
});
