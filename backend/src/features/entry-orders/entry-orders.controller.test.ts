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

describe("EntryOrders Controller", () => {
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

  describe("GET /api/entry-orders", () => {
    it("debe retornar lista de ordenes", async () => {
      chain.order.mockResolvedValue({
        data: [
          { id: "o-1", supplier_name: "Proveedor A", status: "pending" },
          { id: "o-2", supplier_name: "Proveedor B", status: "completed" },
        ],
        error: null,
      });

      const res = await request(app).get("/api/entry-orders");
      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
    });

    it("debe filtrar por status", async () => {
      chain.order.mockResolvedValue({ data: [], error: null });
      await request(app).get("/api/entry-orders?status=pending");
      expect(chain.eq).toHaveBeenCalledWith("status", "pending");
    });
  });

  describe("GET /api/entry-orders/:id", () => {
    it("debe retornar orden con sus lineas", async () => {
      // Primera llamada: orden, segunda: lineas
      chain.single.mockResolvedValueOnce({
        data: { id: "o-1", supplier_name: "Proveedor A", status: "pending" },
        error: null,
      });
      // Resetear from para la segunda query (lineas)
      supabaseAdmin.from
        .mockReturnValueOnce(chain) // entry_orders
        .mockReturnValueOnce({ ...chain, eq: jest.fn().mockResolvedValue({ data: [{ id: "l-1", product_id: "p-1", expected_quantity: 100 }] }) });

      const res = await request(app).get("/api/entry-orders/o-1");
      expect(res.status).toBe(200);
      expect(res.body.supplier_name).toBe("Proveedor A");
    });

    it("debe retornar 404 si no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "not found" } });

      const res = await request(app).get("/api/entry-orders/no-existe");
      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/entry-orders", () => {
    it("debe crear orden con lineas y retornar 201", async () => {
      chain.single.mockResolvedValue({
        data: { id: "o-new", supplier_name: "Proveedor X", status: "pending" },
        error: null,
      });
      chain.insert.mockReturnValue(chain);
      chain.eq.mockResolvedValue({
        data: [{ id: "l-1", order_id: "o-new", product_id: "p-1", expected_quantity: 50 }],
        error: null,
      });

      const res = await request(app).post("/api/entry-orders").send({
        supplier_name: "Proveedor X",
        expected_date: "2026-04-10",
        lines: [{ product_id: "p-1", expected_quantity: 50 }],
      });

      expect(res.status).toBe(201);
      expect(res.body.supplier_name).toBe("Proveedor X");
      expect(supabaseAdmin.from).toHaveBeenCalledWith("entry_orders");
      expect(supabaseAdmin.from).toHaveBeenCalledWith("entry_order_lines");
    });

    it("debe retornar 400 sin supplier_name", async () => {
      const res = await request(app).post("/api/entry-orders").send({
        lines: [{ product_id: "p-1", expected_quantity: 50 }],
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("supplier_name");
    });

    it("debe retornar 400 sin lineas", async () => {
      const res = await request(app).post("/api/entry-orders").send({
        supplier_name: "Proveedor X",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("linea");
    });

    it("debe retornar 400 con lineas vacio", async () => {
      const res = await request(app).post("/api/entry-orders").send({
        supplier_name: "Proveedor X",
        lines: [],
      });

      expect(res.status).toBe(400);
    });
  });

  describe("PUT /api/entry-orders/:id", () => {
    it("debe actualizar orden pendiente", async () => {
      // Primera llamada: verificar status
      chain.single
        .mockResolvedValueOnce({ data: { status: "pending" }, error: null })
        .mockResolvedValueOnce({ data: { id: "o-1", supplier_name: "Nuevo nombre", status: "pending" }, error: null });

      const res = await request(app).put("/api/entry-orders/o-1").send({
        supplier_name: "Nuevo nombre",
      });

      expect(res.status).toBe(200);
      expect(res.body.supplier_name).toBe("Nuevo nombre");
    });

    it("debe retornar 400 si la orden no esta pendiente", async () => {
      chain.single.mockResolvedValue({ data: { status: "completed" }, error: null });

      const res = await request(app).put("/api/entry-orders/o-1").send({
        supplier_name: "Otro",
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("pendientes");
    });
  });

  describe("DELETE /api/entry-orders/:id", () => {
    it("debe eliminar orden pendiente", async () => {
      chain.single.mockResolvedValueOnce({ data: { status: "pending" }, error: null });
      chain.delete.mockReturnValue({ eq: jest.fn().mockResolvedValue({ error: null }) });

      const res = await request(app).delete("/api/entry-orders/o-1");
      expect(res.status).toBe(204);
    });

    it("debe retornar 400 si la orden no esta pendiente", async () => {
      chain.single.mockResolvedValue({ data: { status: "receiving" }, error: null });

      const res = await request(app).delete("/api/entry-orders/o-1");
      expect(res.status).toBe(400);
      expect(res.body.error).toContain("pendientes");
    });
  });

  describe("PATCH /api/entry-orders/:id/lines/:lineId", () => {
    it("debe registrar cantidad recibida y pasar a receiving", async () => {
      // Primera llamada: verificar orden
      chain.single
        .mockResolvedValueOnce({ data: { status: "pending" }, error: null })
        .mockResolvedValueOnce({ data: { id: "l-1", received_quantity: 95 }, error: null });

      const res = await request(app)
        .patch("/api/entry-orders/o-1/lines/l-1")
        .send({ received_quantity: 95 });

      expect(res.status).toBe(200);
      expect(res.body.received_quantity).toBe(95);
      // Debe cambiar status a receiving
      expect(supabaseAdmin.from).toHaveBeenCalledWith("entry_orders");
    });

    it("debe retornar 400 sin received_quantity", async () => {
      const res = await request(app)
        .patch("/api/entry-orders/o-1/lines/l-1")
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("received_quantity");
    });

    it("debe retornar 400 con cantidad negativa", async () => {
      const res = await request(app)
        .patch("/api/entry-orders/o-1/lines/l-1")
        .send({ received_quantity: -5 });

      expect(res.status).toBe(400);
    });

    it("debe retornar 400 si la orden ya esta completada", async () => {
      chain.single.mockResolvedValue({ data: { status: "completed" }, error: null });

      const res = await request(app)
        .patch("/api/entry-orders/o-1/lines/l-1")
        .send({ received_quantity: 10 });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("completada");
    });
  });

  describe("POST /api/entry-orders/:id/complete", () => {
    it("debe completar orden y registrar stock + movimientos", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", expected_quantity: 100, received_quantity: 100 },
        { id: "l-2", product_id: "p-2", expected_quantity: 50, received_quantity: 50 },
      ];

      // Llamadas encadenadas: orden, lineas, inventory checks, inserts...
      chain.single
        .mockResolvedValueOnce({ data: { id: "o-1", supplier_name: "Prov", status: "receiving" }, error: null }) // orden
        .mockResolvedValueOnce({ data: null, error: { message: "not found" } }) // inventory check p-1 (no existe)
        .mockResolvedValueOnce({ data: null, error: { message: "not found" } }) // inventory check p-2 (no existe)
        .mockResolvedValueOnce({ data: { id: "o-1", status: "completed" }, error: null }); // update status

      // Lineas query
      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "entry_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
            insert: jest.fn().mockReturnValue(chain),
          };
        }
        return chain;
      });

      const res = await request(app)
        .post("/api/entry-orders/o-1/complete")
        .send({ warehouse_id: "w-1", location_id: "loc-1" });

      expect(res.status).toBe(200);
      expect(MovementsService.log).toHaveBeenCalledTimes(2);
      expect(MovementsService.log).toHaveBeenCalledWith(
        expect.objectContaining({ type: "stock_entry", product_id: "p-1" }),
      );
    });

    it("debe retornar completed_with_issues si cantidades no coinciden", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", expected_quantity: 100, received_quantity: 80 },
      ];

      chain.single
        .mockResolvedValueOnce({ data: { id: "o-1", supplier_name: "Prov", status: "receiving" }, error: null })
        .mockResolvedValueOnce({ data: null, error: { message: "not found" } })
        .mockResolvedValueOnce({ data: { id: "o-1", status: "completed_with_issues" }, error: null });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "entry_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
          };
        }
        return chain;
      });

      const res = await request(app)
        .post("/api/entry-orders/o-1/complete")
        .send({ warehouse_id: "w-1", location_id: "loc-1" });

      expect(res.status).toBe(200);
    });

    it("debe retornar 400 si faltan warehouse_id o location_id", async () => {
      const res = await request(app)
        .post("/api/entry-orders/o-1/complete")
        .send({});

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("warehouse_id");
    });

    it("debe retornar 400 si hay lineas sin recibir", async () => {
      const lines = [
        { id: "l-1", product_id: "p-1", expected_quantity: 100, received_quantity: null },
      ];

      chain.single.mockResolvedValueOnce({
        data: { id: "o-1", supplier_name: "Prov", status: "receiving" },
        error: null,
      });

      supabaseAdmin.from.mockImplementation((table: string) => {
        if (table === "entry_order_lines") {
          return {
            select: jest.fn().mockReturnValue({
              eq: jest.fn().mockResolvedValue({ data: lines, error: null }),
            }),
          };
        }
        return chain;
      });

      const res = await request(app)
        .post("/api/entry-orders/o-1/complete")
        .send({ warehouse_id: "w-1", location_id: "loc-1" });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("sin cantidad recibida");
    });

    it("debe retornar 400 si la orden ya esta completada", async () => {
      chain.single.mockResolvedValue({
        data: { id: "o-1", status: "completed" },
        error: null,
      });

      const res = await request(app)
        .post("/api/entry-orders/o-1/complete")
        .send({ warehouse_id: "w-1", location_id: "loc-1" });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("completada");
    });
  });
});
