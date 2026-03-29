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

describe("Products Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain); chain.insert.mockReturnValue(chain); chain.update.mockReturnValue(chain);
    chain.delete.mockReturnValue(chain); chain.eq.mockReturnValue(chain);
    chain.single.mockResolvedValue({ data: null, error: null }); chain.order.mockResolvedValue({ data: [], error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/products", () => {
    it("debe retornar lista de productos", async () => {
      chain.order.mockResolvedValue({ data: [{ id: "p-1", sku: "SKU-001", name: "Tornillo" }], error: null });
      const res = await request(app).get("/api/products");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });
  });

  describe("GET /api/products/:id", () => {
    it("debe retornar un producto por id", async () => {
      chain.single.mockResolvedValue({ data: { id: "p-1", name: "Tornillo" }, error: null });
      const res = await request(app).get("/api/products/p-1");
      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Tornillo");
    });

    it("debe retornar 404 si no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Not found" } });
      const res = await request(app).get("/api/products/p-999");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/products", () => {
    it("debe crear un producto", async () => {
      const mockProduct = { id: "p-new", sku: "SKU-002", name: "Tuerca M8" };
      chain.single.mockResolvedValue({ data: mockProduct, error: null });
      const res = await request(app).post("/api/products").send({ sku: "SKU-002", name: "Tuerca M8", price: 0.15 });
      expect(res.status).toBe(201);
      expect(res.body.sku).toBe("SKU-002");
    });

    it("debe retornar 400 si faltan campos", async () => {
      const res = await request(app).post("/api/products").send({ name: "Test" });
      expect(res.status).toBe(400);
    });

    it("debe retornar 409 si el SKU ya existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "duplicate key", code: "23505" } });
      const res = await request(app).post("/api/products").send({ sku: "SKU-001", name: "Dup" });
      expect(res.status).toBe(409);
    });
  });

  describe("PUT /api/products/:id", () => {
    it("debe actualizar un producto", async () => {
      chain.single.mockResolvedValue({ data: { id: "p-1", name: "Actualizado" }, error: null });
      const res = await request(app).put("/api/products/p-1").send({ name: "Actualizado" });
      expect(res.status).toBe(200);
    });
  });

  describe("DELETE /api/products/:id", () => {
    it("debe eliminar un producto", async () => {
      const res = await request(app).delete("/api/products/p-1");
      expect(res.status).toBe(204);
    });
  });

  describe("GET /api/products/:id/inventory", () => {
    it("debe retornar el inventario de un producto con stock total", async () => {
      const entries = [
        { id: "i-1", quantity: 50, locations: { code: "01-A-01-1" } },
        { id: "i-2", quantity: 30, locations: { code: "02-B-03-2" } },
      ];
      chain.order.mockResolvedValue({ data: entries, error: null });
      const res = await request(app).get("/api/products/p-1/inventory");
      expect(res.status).toBe(200);
      expect(res.body.total_stock).toBe(80);
      expect(res.body.entries).toHaveLength(2);
    });
  });

  describe("POST /api/products/:id/inventory", () => {
    it("debe asignar producto a una ubicacion", async () => {
      const mockEntry = { id: "i-new", product_id: "p-1", location_id: "l-1", quantity: 25 };
      chain.single.mockResolvedValue({ data: mockEntry, error: null });
      const res = await request(app).post("/api/products/p-1/inventory").send({ location_id: "l-1", warehouse_id: "w-1", quantity: 25 });
      expect(res.status).toBe(201);
      expect(res.body.quantity).toBe(25);
    });

    it("debe retornar 400 si faltan campos", async () => {
      const res = await request(app).post("/api/products/p-1/inventory").send({ location_id: "l-1" });
      expect(res.status).toBe(400);
    });

    it("debe retornar 409 si ya esta en esa ubicacion", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "duplicate", code: "23505" } });
      const res = await request(app).post("/api/products/p-1/inventory").send({ location_id: "l-1", warehouse_id: "w-1", quantity: 10 });
      expect(res.status).toBe(409);
    });
  });

  describe("PUT /api/products/:id/inventory/:inventoryId", () => {
    it("debe actualizar la cantidad", async () => {
      chain.single.mockResolvedValue({ data: { id: "i-1", quantity: 100 }, error: null });
      const res = await request(app).put("/api/products/p-1/inventory/i-1").send({ quantity: 100 });
      expect(res.status).toBe(200);
      expect(res.body.quantity).toBe(100);
    });

    it("debe retornar 400 si quantity es negativa", async () => {
      const res = await request(app).put("/api/products/p-1/inventory/i-1").send({ quantity: -5 });
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/products/:id/inventory/:inventoryId", () => {
    it("debe quitar producto de ubicacion", async () => {
      const res = await request(app).delete("/api/products/p-1/inventory/i-1");
      expect(res.status).toBe(204);
    });
  });
});
