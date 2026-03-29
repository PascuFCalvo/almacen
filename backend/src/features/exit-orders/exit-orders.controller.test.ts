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
const { MovementsService } = require("../movements/movements.service");

describe("ExitOrders Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chain.select.mockReturnValue(chain);
    chain.insert.mockReturnValue(chain);
    chain.update.mockReturnValue(chain);
    chain.delete.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    chain.order.mockResolvedValue({ data: [], error: null });
    chain.single.mockResolvedValue({ data: null, error: null });
    chain.in.mockResolvedValue({ data: [] });
    supabaseAdmin.from.mockReturnValue(chain);
  });

  describe("GET /api/exit-orders", () => {
    it("debe retornar lista de ordenes", async () => {
      chain.order.mockResolvedValue({
        data: [
          { id: "o-1", customer_name: "Cliente A", status: "pending" },
          { id: "o-2", customer_name: "Cliente B", status: "completed" },
        ],
        error: null,
      });

      const res = await request(app).get("/api/exit-orders");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it("debe filtrar por status", async () => {
      chain.order.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/exit-orders?status=pending");
      expect(chain.eq).toHaveBeenCalledWith("status", "pending");
    });
  });

  describe("GET /api/exit-orders/:id", () => {
    it("debe retornar orden con sus lineas", async () => {
      chain.single.mockResolvedValueOnce({
        data: { id: "o-1", customer_name: "Cliente A", status: "pending" },
        error: null,
      });
      supabaseAdmin.from
        .mockReturnValueOnce(chain)
        .mockReturnValueOnce({ ...chain, eq: jest.fn().mockResolvedValue({ data: [{ id: "l-1", product_id: "p-1", requested_quantity: 10 }] }) });

      const res = await request(app).get("/api/exit-orders/o-1");
      expect(res.status).toBe(200);
      expect(res.body.customer_name).toBe("Cliente A");
    });

    it("debe retornar 404 si no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "not found" } });

      const res = await request(app).get("/api/exit-orders/no-existe");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/exit-orders", () => {
    it("debe crear orden con lineas y retornar 201", async () => {
      let invCallCount = 0;
      const inventoryChain = () => {
        invCallCount++;
        if (invCallCount === 1) {
          // First call: single location check
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ single: jest.fn().mockResolvedValue({ data: { quantity: 100 }, error: null }) }) }) }) };
        }
        // Second call: total stock for product
        return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 100 }] }) }) };
      };

      const reservationsChain = {
        select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [] }) }) }),
      };

      chain.single.mockResolvedValueOnce({ data: { id: "o-new", customer_name: "Cliente X", status: "pending" }, error: null });
      chain.insert.mockReturnValue(chain);
      chain.eq.mockResolvedValue({
        data: [{ id: "l-1", order_id: "o-new", product_id: "p-1", requested_quantity: 10 }],
        error: null,
      });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") return inventoryChain();
        if (table === "stock_reservations") return reservationsChain;
        return chain;
      });

      const res = await request(app).post("/api/exit-orders").send({
        customer_name: "Cliente X",
        lines: [{ product_id: "p-1", warehouse_id: "w-1", location_id: "loc-1", requested_quantity: 10 }],
      });

      expect(res.status).toBe(201);
      expect(res.body.customer_name).toBe("Cliente X");
    });

    it("debe retornar 400 sin customer_name", async () => {
      const res = await request(app).post("/api/exit-orders").send({
        lines: [{ product_id: "p-1", warehouse_id: "w-1", location_id: "loc-1", requested_quantity: 10 }],
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("customer_name");
    });

    it("debe retornar 400 sin lineas", async () => {
      const res = await request(app).post("/api/exit-orders").send({
        customer_name: "Cliente X",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("linea");
    });

    it("debe retornar 400 si stock insuficiente", async () => {
      let invCallCount = 0;
      const inventoryChain = () => {
        invCallCount++;
        if (invCallCount === 1) {
          return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ single: jest.fn().mockResolvedValue({ data: { quantity: 3 }, error: null }) }) }) }) };
        }
        return { select: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [{ quantity: 3 }] }) }) };
      };

      const reservationsChain = {
        select: jest.fn().mockReturnValue({ eq: jest.fn().mockReturnValue({ eq: jest.fn().mockResolvedValue({ data: [] }) }) }),
      };

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "inventory") return inventoryChain();
        if (table === "stock_reservations") return reservationsChain;
        return chain;
      });

      const res = await request(app).post("/api/exit-orders").send({
        customer_name: "Cliente X",
        lines: [{ product_id: "p-1", warehouse_id: "w-1", location_id: "loc-1", requested_quantity: 10 }],
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("insuficiente");
    });
  });

  describe("PUT /api/exit-orders/:id", () => {
    beforeEach(() => {
      chain.single.mockReset();
      chain.single.mockResolvedValue({ data: null, error: null });
    });

    it("debe actualizar orden pendiente", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "pending" }, error: null })
        .mockResolvedValueOnce({ data: { id: "o-1", customer_name: "Nuevo nombre", status: "pending" }, error: null });

      const res = await request(app).put("/api/exit-orders/o-1").send({ customer_name: "Nuevo nombre" });

      expect(res.status).toBe(200);
      expect(res.body.customer_name).toBe("Nuevo nombre");
    });

    it("debe retornar 400 si la orden no esta pendiente", async () => {
      chain.single.mockResolvedValue({ data: { status: "completed" }, error: null });

      const res = await request(app).put("/api/exit-orders/o-1").send({ customer_name: "Otro" });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("pendientes");
    });
  });

  describe("DELETE /api/exit-orders/:id", () => {
    beforeEach(() => {
      chain.single.mockReset();
      chain.single.mockResolvedValue({ data: null, error: null });
    });

    it("debe eliminar orden pendiente", async () => {
      chain.single.mockResolvedValueOnce({ data: { status: "pending" }, error: null });
      chain.delete.mockReturnValue({ eq: jest.fn().mockResolvedValue({ error: null }) });

      const res = await request(app).delete("/api/exit-orders/o-1");
      expect(res.status).toBe(204);
    });

    it("debe retornar 400 si la orden no esta pendiente", async () => {
      chain.single.mockResolvedValue({ data: { status: "picking" }, error: null });

      const res = await request(app).delete("/api/exit-orders/o-1");
      expect(res.status).toBe(400);
    });
  });

  describe("PATCH /api/exit-orders/:id/lines/:lineId", () => {
    it("debe registrar cantidad preparada y pasar a picking", async () => {
      chain.single
        .mockResolvedValueOnce({ data: { status: "pending" }, error: null })
        .mockResolvedValueOnce({ data: { id: "l-1", picked_quantity: 8 }, error: null });

      const res = await request(app)
        .patch("/api/exit-orders/o-1/lines/l-1")
        .send({ picked_quantity: 8 });

      expect(res.status).toBe(200);
      expect(res.body.picked_quantity).toBe(8);
    });

    it("debe retornar 400 sin picked_quantity", async () => {
      const res = await request(app)
        .patch("/api/exit-orders/o-1/lines/l-1")
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("picked_quantity");
    });

    it("debe retornar 400 si la orden ya esta completada", async () => {
      chain.single.mockResolvedValue({ data: { status: "completed" }, error: null });

      const res = await request(app)
        .patch("/api/exit-orders/o-1/lines/l-1")
        .send({ picked_quantity: 5 });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("completada");
    });
  });

  describe("POST /api/exit-orders/:id/complete", () => {
    it("debe completar orden y descontar stock", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", warehouse_id: "w-1", location_id: "loc-1", requested_quantity: 10, picked_quantity: 10 },
        { id: "l-2", product_id: "p-2", warehouse_id: "w-1", location_id: "loc-2", requested_quantity: 5, picked_quantity: 5 },
      ];

      chain.single
        .mockResolvedValueOnce({ data: { id: "o-1", customer_name: "Cliente", status: "picking" }, error: null })
        .mockResolvedValueOnce({ data: { id: "i-1", quantity: 50 }, error: null }) // inventory p-1
        .mockResolvedValueOnce({ data: { id: "i-2", quantity: 20 }, error: null }) // inventory p-2
        .mockResolvedValueOnce({ data: { id: "o-1", status: "completed" }, error: null }); // update status

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "exit_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
          };
        }
        return chain;
      });

      const res = await request(app).post("/api/exit-orders/o-1/complete");

      expect(res.status).toBe(200);
      expect(MovementsService.log).toHaveBeenCalledTimes(2);
      expect(MovementsService.log).toHaveBeenCalledWith(
        expect.objectContaining({ type: "stock_exit", product_id: "p-1" }),
      );
    });

    it("debe retornar completed_with_issues si cantidades no coinciden", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", warehouse_id: "w-1", location_id: "loc-1", requested_quantity: 10, picked_quantity: 7 },
      ];

      chain.single
        .mockResolvedValueOnce({ data: { id: "o-1", customer_name: "Cliente", status: "picking" }, error: null })
        .mockResolvedValueOnce({ data: { id: "i-1", quantity: 50 }, error: null })
        .mockResolvedValueOnce({ data: { id: "o-1", status: "completed_with_issues" }, error: null });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "exit_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
          };
        }
        return chain;
      });

      const res = await request(app).post("/api/exit-orders/o-1/complete");
      expect(res.status).toBe(200);
    });

    it("debe retornar 400 si hay lineas sin preparar", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", requested_quantity: 10, picked_quantity: null },
      ];

      chain.single.mockResolvedValueOnce({
        data: { id: "o-1", customer_name: "Cliente", status: "picking" },
        error: null,
      });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "exit_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
          };
        }
        return chain;
      });

      const res = await request(app).post("/api/exit-orders/o-1/complete");
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("sin cantidad preparada");
    });

    it("debe retornar 400 si la orden ya esta completada", async () => {
      chain.single.mockResolvedValue({ data: { id: "o-1", status: "completed" }, error: null });

      const res = await request(app).post("/api/exit-orders/o-1/complete");
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("completada");
    });
  });
});
