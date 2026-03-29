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

describe("Warehouses Controller", () => {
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

  describe("GET /api/warehouses", () => {
    it("debe retornar lista de almacenes", async () => {
      const mockWarehouses = [
        { id: "w-1", name: "Almacen Principal", layout: "aisles" },
        { id: "w-2", name: "Almacen Frio", layout: "zones" },
      ];
      chain.order.mockResolvedValue({ data: mockWarehouses, error: null });

      const res = await request(app).get("/api/warehouses");

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });
  });

  describe("GET /api/warehouses/:id", () => {
    it("debe retornar un almacen por id", async () => {
      const mockWarehouse = { id: "w-1", name: "Almacen Principal", layout: "aisles" };
      chain.single.mockResolvedValue({ data: mockWarehouse, error: null });

      const res = await request(app).get("/api/warehouses/w-1");

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Almacen Principal");
    });

    it("debe retornar 404 si no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Not found" } });

      const res = await request(app).get("/api/warehouses/w-999");

      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/warehouses", () => {
    it("debe crear un almacen de tipo aisles y generar ubicaciones", async () => {
      const mockWarehouse = {
        id: "w-new",
        name: "Almacen Test",
        layout: "aisles",
        config: { aisles: 1, shelves_per_aisle: 1, positions_per_shelf: 2, levels_per_position: 2 },
      };

      // insert().select().single() for warehouse creation
      chain.single.mockResolvedValue({ data: mockWarehouse, error: null });
      // insert().select() for locations (returns chain which resolves via .select)
      chain.select.mockReturnValue(chain);

      const res = await request(app)
        .post("/api/warehouses")
        .send({
          name: "Almacen Test",
          layout: "aisles",
          config: { aisles: 1, shelves_per_aisle: 1, positions_per_shelf: 2, levels_per_position: 2 },
        });

      expect(res.status).toBe(201);
      expect(res.body.warehouse.name).toBe("Almacen Test");
      expect(res.body.locations_created).toBe(4); // 1*1*2*2
    });

    it("debe retornar 400 si faltan campos", async () => {
      const res = await request(app)
        .post("/api/warehouses")
        .send({ name: "Test" });

      expect(res.status).toBe(400);
    });

    it("debe retornar 400 si el layout es invalido", async () => {
      const res = await request(app)
        .post("/api/warehouses")
        .send({ name: "Test", layout: "invalid", config: {} });

      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/warehouses/:id", () => {
    it("debe actualizar el nombre de un almacen", async () => {
      const mockUpdated = { id: "w-1", name: "Nombre Nuevo", layout: "aisles" };
      chain.single.mockResolvedValue({ data: mockUpdated, error: null });

      const res = await request(app)
        .put("/api/warehouses/w-1")
        .send({ name: "Nombre Nuevo" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Nombre Nuevo");
    });

    it("debe retornar 500 si falla la actualizacion", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Update failed" } });

      const res = await request(app)
        .put("/api/warehouses/w-1")
        .send({ name: "Test" });

      expect(res.status).toBe(500);
    });
  });

  describe("POST /api/warehouses/:id/reconfigure", () => {
    it("debe regenerar ubicaciones preservando las ocupadas que coinciden", async () => {
      // 1. fetch existing locations
      const existingLocations = [
        { id: "l-1", code: "01-A-01-1", occupied: true },
        { id: "l-2", code: "01-A-01-2", occupied: false },
        { id: "l-3", code: "01-A-02-1", occupied: true },  // este no existira en el nuevo config
      ];
      chain.order.mockResolvedValueOnce({ data: existingLocations, error: null });

      // 2. delete old locations
      chain.eq.mockReturnValue(chain);
      chain.delete.mockReturnValue(chain);

      // 3. update warehouse config
      chain.single.mockResolvedValueOnce({ data: { id: "w-1" }, error: null });

      // 4. insert new locations
      chain.select.mockReturnValue(chain);

      const res = await request(app)
        .post("/api/warehouses/w-1/reconfigure")
        .send({
          config: { aisles: 1, shelves_per_aisle: 1, positions_per_shelf: 1, levels_per_position: 2 },
          layout: "aisles",
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("locations_created");
      expect(res.body).toHaveProperty("preserved");
      expect(res.body).toHaveProperty("lost");
    });

    it("debe retornar 400 si falta config o layout", async () => {
      const res = await request(app)
        .post("/api/warehouses/w-1/reconfigure")
        .send({ config: {} });

      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/warehouses/:id/locations", () => {
    it("debe retornar las ubicaciones de un almacen", async () => {
      const mockLocations = [
        { id: "l-1", code: "01-A-01-1", occupied: false },
        { id: "l-2", code: "01-A-01-2", occupied: true },
      ];
      chain.order.mockResolvedValue({ data: mockLocations, error: null });

      const res = await request(app).get("/api/warehouses/w-1/locations");

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });
  });

  describe("DELETE /api/warehouses/:id", () => {
    it("debe eliminar un almacen y retornar 204", async () => {
      chain.eq.mockReturnValue(chain);
      chain.single.mockResolvedValue({ data: null, error: null });

      const res = await request(app).delete("/api/warehouses/w-1");

      expect(res.status).toBe(204);
    });
  });
});
