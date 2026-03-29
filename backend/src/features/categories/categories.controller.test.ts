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
  return { supabase: {}, supabaseAdmin: { from: jest.fn().mockReturnValue(chain), auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } } }, __chain: chain };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");

describe("Categories Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain); chain.update.mockReturnValue(chain);
    chain.delete.mockReturnValue(chain); chain.eq.mockReturnValue(chain);
    chain.single.mockResolvedValue({ data: null, error: null }); chain.order.mockResolvedValue({ data: [], error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/categories", () => {
    it("debe retornar lista de categorias", async () => {
      chain.order.mockResolvedValue({ data: [{ id: "c-1", name: "Ferreteria" }], error: null });
      const res = await request(app).get("/api/categories");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe("POST /api/categories", () => {
    it("debe crear una categoria", async () => {
      chain.single.mockResolvedValue({ data: { id: "c-new", name: "Electronica" }, error: null });
      const res = await request(app).post("/api/categories").send({ name: "Electronica" });
      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Electronica");
    });

    it("debe retornar 400 si falta name", async () => {
      const res = await request(app).post("/api/categories").send({});
      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/categories/:id", () => {
    it("debe actualizar una categoria", async () => {
      chain.single.mockResolvedValue({ data: { id: "c-1", name: "Actualizada" }, error: null });
      const res = await request(app).put("/api/categories/c-1").send({ name: "Actualizada" });
      expect(res.status).toBe(200);
    });
  });

  describe("DELETE /api/categories/:id", () => {
    it("debe eliminar una categoria", async () => {
      const res = await request(app).delete("/api/categories/c-1");
      expect(res.status).toBe(204);
    });
  });
});
