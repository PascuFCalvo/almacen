import request from "supertest";
import { app } from "../../app";

jest.mock("../../shared/middlewares/auth.middleware", () => ({
  authMiddleware: jest.fn((_req: any, _res: any, next: any) => {
    _req.user = { id: "user-1" };
    next();
  }),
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

describe("Alerts Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    chain.order.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/alerts", () => {
    it("debe retornar alertas de stock bajo minimo", async () => {
      const products = [
        { id: "p-1", sku: "SKU-1", name: "Producto A", min_stock: 10, max_stock: 0, categories: null },
        { id: "p-2", sku: "SKU-2", name: "Producto B", min_stock: 5, max_stock: 0, categories: { name: "Cat" } },
        { id: "p-3", sku: "SKU-3", name: "Producto C", min_stock: 0, max_stock: 0, categories: null },
      ];
      const inventory = [
        { product_id: "p-1", quantity: 3 },
        { product_id: "p-2", quantity: 10 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "products") {
          return { select: jest.fn().mockReturnValue({ order: jest.fn().mockResolvedValue({ data: products, error: null }) }) };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockResolvedValue({ data: inventory }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/alerts");

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
      expect(res.body.below_min).toBe(1);
      expect(res.body.above_max).toBe(0);
      expect(res.body.alerts[0].sku).toBe("SKU-1");
      expect(res.body.alerts[0].type).toBe("below_min");
      expect(res.body.alerts[0].difference).toBe(7);
    });

    it("debe retornar alertas de stock sobre maximo", async () => {
      const products = [
        { id: "p-1", sku: "SKU-1", name: "Producto A", min_stock: 0, max_stock: 50, categories: null },
      ];
      const inventory = [
        { product_id: "p-1", quantity: 80 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "products") {
          return { select: jest.fn().mockReturnValue({ order: jest.fn().mockResolvedValue({ data: products, error: null }) }) };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockResolvedValue({ data: inventory }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/alerts");

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(1);
      expect(res.body.above_max).toBe(1);
      expect(res.body.alerts[0].type).toBe("above_max");
      expect(res.body.alerts[0].difference).toBe(30);
    });

    it("debe filtrar por tipo", async () => {
      const products = [
        { id: "p-1", sku: "SKU-1", name: "A", min_stock: 10, max_stock: 100, categories: null },
      ];
      const inventory = [
        { product_id: "p-1", quantity: 3 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "products") {
          return { select: jest.fn().mockReturnValue({ order: jest.fn().mockResolvedValue({ data: products, error: null }) }) };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockResolvedValue({ data: inventory }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/alerts?type=below_min");

      expect(res.status).toBe(200);
      expect(res.body.alerts.every((a: any) => a.type === "below_min")).toBe(true);
    });

    it("debe retornar lista vacia si no hay alertas", async () => {
      const products = [
        { id: "p-1", sku: "SKU-1", name: "A", min_stock: 5, max_stock: 100, categories: null },
      ];
      const inventory = [
        { product_id: "p-1", quantity: 50 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "products") {
          return { select: jest.fn().mockReturnValue({ order: jest.fn().mockResolvedValue({ data: products, error: null }) }) };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockResolvedValue({ data: inventory }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/alerts");

      expect(res.status).toBe(200);
      expect(res.body.total).toBe(0);
      expect(res.body.alerts).toHaveLength(0);
    });

    it("debe ordenar por diferencia descendente", async () => {
      const products = [
        { id: "p-1", sku: "SKU-1", name: "A", min_stock: 10, max_stock: 0, categories: null },
        { id: "p-2", sku: "SKU-2", name: "B", min_stock: 100, max_stock: 0, categories: null },
      ];
      const inventory = [
        { product_id: "p-1", quantity: 5 },
        { product_id: "p-2", quantity: 10 },
      ];

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "products") {
          return { select: jest.fn().mockReturnValue({ order: jest.fn().mockResolvedValue({ data: products, error: null }) }) };
        }
        if (table === "inventory") {
          return { select: jest.fn().mockResolvedValue({ data: inventory }) };
        }
        return chain;
      });

      const res = await request(app).get("/api/alerts");

      expect(res.body.alerts[0].sku).toBe("SKU-2"); // diferencia 90
      expect(res.body.alerts[1].sku).toBe("SKU-1"); // diferencia 5
    });
  });
});
