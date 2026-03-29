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

describe("Reservations Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain); chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain); chain.order.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/reservations", () => {
    it("debe retornar lista de reservas", async () => {
      chain.order.mockResolvedValue({ data: [{ id: "r-1", status: "active" }], error: null });
      const res = await request(app).get("/api/reservations");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it("debe filtrar por status", async () => {
      chain.order.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/reservations?status=active");
      expect(chain.eq).toHaveBeenCalledWith("status", "active");
    });
  });

  describe("GET /api/reservations/product/:productId", () => {
    it("debe retornar disponibilidad del producto", async () => {
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 100 }] }) }) };
        }
        if (table === "stock_reservations") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 20 }] }) }) }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/reservations/product/p-1");
      expect(res.status).toBe(200);
      expect(res.body.total_stock).toBe(100);
      expect(res.body.reserved_stock).toBe(20);
      expect(res.body.available_stock).toBe(80);
    });
  });

  describe("POST /api/reservations", () => {
    it("debe crear reserva cuando hay stock disponible", async () => {
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 100 }] }) }) };
        }
        if (table === "stock_reservations") {
          const innerChain = {
            select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [] }) }) }),
            insert: jest.fn().mockReturnValue({ select: jest.fn().mockReturnValue({ single: jest.fn().mockResolvedValue({ data: { id: "r-new", product_id: "p-1", quantity: 30, status: "active" }, error: null }) }) }),
          };
          return innerChain;
        }
        return chain;
      });

      const res = await request(app).post("/api/reservations").send({
        product_id: "p-1", quantity: 30, reason: "Pedido cliente X",
      });

      expect(res.status).toBe(201);
      expect(res.body.quantity).toBe(30);
    });

    it("debe retornar 400 sin campos obligatorios", async () => {
      const res = await request(app).post("/api/reservations").send({ product_id: "p-1" });
      expect(res.status).toBe(400);
    });

    it("debe retornar 400 si stock insuficiente", async () => {
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 10 }] }) }) };
        }
        if (table === "stock_reservations") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 5 }] }) }) }) };
        }
        return chain;
      });

      const res = await request(app).post("/api/reservations").send({
        product_id: "p-1", quantity: 20, reason: "Test",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("insuficiente");
    });
  });

  describe("POST /api/reservations/:id/release", () => {
    it("debe liberar reserva activa", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "active" }, error: null })
        .mockResolvedValueOnce({ data: { id: "r-1", status: "released" }, error: null });

      const res = await request(app).post("/api/reservations/r-1/release");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("released");
    });

    it("debe retornar 400 si no esta activa", async () => {
      chain.single.mockResolvedValue({ data: { status: "released" }, error: null });

      const res = await request(app).post("/api/reservations/r-1/release");
      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/reservations/:id/convert", () => {
    it("debe convertir reserva activa", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "active" }, error: null })
        .mockResolvedValueOnce({ data: { id: "r-1", status: "converted" }, error: null });

      const res = await request(app).post("/api/reservations/r-1/convert");
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("converted");
    });
  });

  describe("DELETE /api/reservations/:id", () => {
    it("debe eliminar reserva activa", async () => {
      chain.single.mockResolvedValueOnce({ data: { status: "active" }, error: null });
      chain.delete.mockReturnValue({ eq: jest.fn().mockResolvedValue({ error: null }) });

      const res = await request(app).delete("/api/reservations/r-1");
      expect(res.status).toBe(204);
    });

    it("debe retornar 400 si no esta activa", async () => {
      chain.single.mockResolvedValue({ data: { status: "converted" }, error: null });

      const res = await request(app).delete("/api/reservations/r-1");
      expect(res.status).toBe(400);
    });
  });
});
