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
  chain.order = jest.fn().mockReturnValue(chain); chain.limit = jest.fn().mockResolvedValue({ data: [], error: null });
  chain.in = jest.fn().mockResolvedValue({ data: [] }); chain.ilike = jest.fn().mockReturnValue(chain);
  chain.not = jest.fn().mockReturnValue(chain); chain.lte = jest.fn().mockReturnValue(chain);
  return { supabase: {}, supabaseAdmin: { from: jest.fn().mockReturnValue(chain), auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } } }, __chain: chain };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");

describe("SerialNumbers Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain); chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain); chain.order.mockReturnValue(chain);
    chain.limit.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    chain.ilike.mockReturnValue(chain);
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/serial-numbers", () => {
    it("debe retornar lista de serials", async () => {
      chain.limit.mockResolvedValue({ data: [{ id: "s-1", serial: "SN-001" }], error: null });
      const res = await request(app).get("/api/serial-numbers");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it("debe buscar por serial", async () => {
      chain.limit.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/serial-numbers?search=SN-001");
      expect(chain.ilike).toHaveBeenCalledWith("serial", "%SN-001%");
    });
  });

  describe("GET /api/serial-numbers/lookup/:serial", () => {
    it("debe retornar serial con historial", async () => {
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "serial_numbers") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ single: jest.fn().mockResolvedValue({ data: { id: "s-1", serial: "SN-001", product_id: "p-1" }, error: null }) }) }) };
        }
        if (table === "movements") {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ order: jest.fn().mockReturnValue({ limit: jest.fn().mockResolvedValue({ data: [{ id: "m-1" }] }) }) }) }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/serial-numbers/lookup/SN-001");
      expect(res.status).toBe(200);
      expect(res.body.serial).toBe("SN-001");
      expect(res.body.movements).toHaveLength(1);
    });

    it("debe retornar 404 si no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "not found" } });
      const res = await request(app).get("/api/serial-numbers/lookup/NO-EXISTE");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/serial-numbers", () => {
    it("debe registrar serials en bulk", async () => {
      chain.select.mockResolvedValue({ data: [{ id: "s-1", serial: "SN-001" }, { id: "s-2", serial: "SN-002" }], error: null });

      const res = await request(app).post("/api/serial-numbers").send({
        product_id: "p-1", serials: ["SN-001", "SN-002"], warehouse_id: "w-1", location_id: "l-1",
      });
      expect(res.status).toBe(201);
      expect(res.body.created).toBe(2);
    });

    it("debe retornar 400 sin campos obligatorios", async () => {
      const res = await request(app).post("/api/serial-numbers").send({ product_id: "p-1" });
      expect(res.status).toBe(400);
    });

    it("debe retornar 409 si serial duplicado", async () => {
      chain.select.mockResolvedValue({ data: null, error: { code: "23505", message: "duplicate" } });

      const res = await request(app).post("/api/serial-numbers").send({
        product_id: "p-1", serials: ["SN-001"],
      });
      expect(res.status).toBe(409);
    });
  });

  describe("PATCH /api/serial-numbers/:id", () => {
    it("debe actualizar status", async () => {
      chain.single.mockResolvedValue({ data: { id: "s-1", status: "shipped" }, error: null });

      const res = await request(app).patch("/api/serial-numbers/s-1").send({ status: "shipped" });
      expect(res.status).toBe(200);
      expect(res.body.status).toBe("shipped");
    });

    it("debe retornar 400 sin status", async () => {
      const res = await request(app).patch("/api/serial-numbers/s-1").send({});
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/serial-numbers/:id", () => {
    it("debe eliminar serial", async () => {
      chain.eq.mockResolvedValue({ error: null });
      const res = await request(app).delete("/api/serial-numbers/s-1");
      expect(res.status).toBe(204);
    });
  });
});
