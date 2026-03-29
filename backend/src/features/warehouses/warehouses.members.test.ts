import request from "supertest";
import { app } from "../../app";

jest.mock("../../shared/middlewares/auth.middleware", () => ({
  authMiddleware: jest.fn((_req: any, _res: any, next: any) => next()),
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

  return {
    supabase: {},
    supabaseAdmin: {
      from: jest.fn().mockReturnValue(chain),
      auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } },
    },
    __chain: chain,
  };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");

describe("Warehouse Members", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain);
    chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain);
    chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    chain.single.mockResolvedValue({ data: null, error: null });
    chain.order.mockResolvedValue({ data: [], error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/warehouses/:id/members", () => {
    it("debe retornar los miembros de un almacen", async () => {
      const mockMembers = [
        { id: "m-1", user_id: "u-1", role: "manager", profiles: { full_name: "Admin", email: "admin@test.com" } },
        { id: "m-2", user_id: "u-2", role: "operario", profiles: { full_name: "Ana", email: "ana@test.com" } },
      ];
      chain.order.mockResolvedValue({ data: mockMembers, error: null });

      const res = await request(app).get("/api/warehouses/w-1/members");

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it("debe retornar 500 si hay error", async () => {
      chain.order.mockResolvedValue({ data: null, error: { message: "DB error" } });

      const res = await request(app).get("/api/warehouses/w-1/members");

      expect(res.status).toBe(500);
    });
  });

  describe("POST /api/warehouses/:id/members", () => {
    it("debe agregar un usuario al almacen", async () => {
      const mockMember = { id: "m-new", warehouse_id: "w-1", user_id: "u-3", role: "operario" };
      chain.single.mockResolvedValue({ data: mockMember, error: null });

      const res = await request(app)
        .post("/api/warehouses/w-1/members")
        .send({ user_id: "u-3", role: "operario" });

      expect(res.status).toBe(201);
      expect(res.body.user_id).toBe("u-3");
      expect(res.body.role).toBe("operario");
    });

    it("debe retornar 400 si falta user_id", async () => {
      const res = await request(app)
        .post("/api/warehouses/w-1/members")
        .send({ role: "operario" });

      expect(res.status).toBe(400);
    });

    it("debe retornar 409 si el usuario ya esta asignado", async () => {
      chain.single.mockResolvedValue({
        data: null,
        error: { message: "duplicate key", code: "23505" },
      });

      const res = await request(app)
        .post("/api/warehouses/w-1/members")
        .send({ user_id: "u-1" });

      expect(res.status).toBe(409);
    });
  });

  describe("PUT /api/warehouses/:id/members/:userId", () => {
    it("debe actualizar el rol de un miembro", async () => {
      const mockUpdated = { id: "m-1", user_id: "u-1", role: "manager" };
      chain.single.mockResolvedValue({ data: mockUpdated, error: null });

      const res = await request(app)
        .put("/api/warehouses/w-1/members/u-1")
        .send({ role: "manager" });

      expect(res.status).toBe(200);
      expect(res.body.role).toBe("manager");
    });

    it("debe retornar 400 si el rol es invalido", async () => {
      const res = await request(app)
        .put("/api/warehouses/w-1/members/u-1")
        .send({ role: "ceo" });

      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/warehouses/:id/members/:userId", () => {
    it("debe eliminar un miembro y retornar 204", async () => {
      chain.eq.mockReturnValue(chain);
      chain.single.mockResolvedValue({ data: null, error: null });

      const res = await request(app).delete("/api/warehouses/w-1/members/u-1");

      expect(res.status).toBe(204);
    });

    it("debe retornar 500 si falla", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Error" } });

      const res = await request(app).delete("/api/warehouses/w-1/members/u-1");

      expect(res.status).toBe(500);
    });
  });
});
