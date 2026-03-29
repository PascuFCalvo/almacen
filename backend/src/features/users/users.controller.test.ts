import request from "supertest";
import { app } from "../../app";

// Mock auth middleware
jest.mock("../../shared/middlewares/auth.middleware", () => ({
  authMiddleware: jest.fn((_req: any, _res: any, next: any) => next()),
}));

// Mock supabaseAdmin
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
      auth: {
        admin: {
          createUser: jest.fn(),
          deleteUser: jest.fn(),
        },
      },
    },
    __chain: chain,
  };
});

const { supabaseAdmin, __chain: chain } = require("../../config/supabase");

describe("Users Controller", () => {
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

  describe("GET /api/users", () => {
    it("debe retornar lista de usuarios", async () => {
      const mockUsers = [
        { id: "uuid-1", full_name: "Admin", email: "admin@test.com", role: "admin" },
        { id: "uuid-2", full_name: "Ana", email: "ana@test.com", role: "almacenero" },
      ];
      chain.order.mockResolvedValue({ data: mockUsers, error: null });

      const res = await request(app).get("/api/users");

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(2);
      expect(res.body[0].email).toBe("admin@test.com");
    });

    it("debe retornar 500 si hay error en la base de datos", async () => {
      chain.order.mockResolvedValue({ data: null, error: { message: "DB error" } });

      const res = await request(app).get("/api/users");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("DB error");
    });
  });

  describe("GET /api/users/:id", () => {
    it("debe retornar un usuario por id", async () => {
      const mockUser = { id: "uuid-1", full_name: "Admin", email: "admin@test.com" };
      chain.single.mockResolvedValue({ data: mockUser, error: null });

      const res = await request(app).get("/api/users/uuid-1");

      expect(res.status).toBe(200);
      expect(res.body.full_name).toBe("Admin");
    });

    it("debe retornar 404 si el usuario no existe", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Not found" } });

      const res = await request(app).get("/api/users/uuid-inexistente");

      expect(res.status).toBe(404);
      expect(res.body.error).toBe("Usuario no encontrado");
    });
  });

  describe("POST /api/users", () => {
    it("debe crear un usuario con todos los campos", async () => {
      const mockProfile = {
        id: "uuid-new",
        email: "nuevo@test.com",
        full_name: "Nuevo Usuario",
        role: "supervisor",
        phone: "612345678",
      };

      supabaseAdmin.auth.admin.createUser.mockResolvedValue({
        data: { user: { id: "uuid-new" } },
        error: null,
      });
      chain.single.mockResolvedValue({ data: mockProfile, error: null });

      const res = await request(app)
        .post("/api/users")
        .send({
          email: "nuevo@test.com",
          password: "Pass123!",
          full_name: "Nuevo Usuario",
          role: "supervisor",
          phone: "612345678",
        });

      expect(res.status).toBe(201);
      expect(res.body.email).toBe("nuevo@test.com");
      expect(res.body.role).toBe("supervisor");
      expect(supabaseAdmin.auth.admin.createUser).toHaveBeenCalledWith({
        email: "nuevo@test.com",
        password: "Pass123!",
        email_confirm: true,
        user_metadata: { full_name: "Nuevo Usuario" },
      });
    });

    it("debe retornar 400 si faltan campos obligatorios", async () => {
      const res = await request(app)
        .post("/api/users")
        .send({ email: "test@test.com" });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("obligatorios");
    });

    it("debe retornar 409 si el email ya existe", async () => {
      supabaseAdmin.auth.admin.createUser.mockResolvedValue({
        data: { user: null },
        error: { message: "User already registered" },
      });

      const res = await request(app)
        .post("/api/users")
        .send({
          email: "existe@test.com",
          password: "Pass123!",
          full_name: "Existe",
        });

      expect(res.status).toBe(409);
    });
  });

  describe("PUT /api/users/:id", () => {
    it("debe actualizar un usuario", async () => {
      const mockUpdated = {
        id: "uuid-1",
        full_name: "Nombre Actualizado",
        role: "supervisor",
      };
      chain.single.mockResolvedValue({ data: mockUpdated, error: null });

      const res = await request(app)
        .put("/api/users/uuid-1")
        .send({ full_name: "Nombre Actualizado", role: "supervisor" });

      expect(res.status).toBe(200);
      expect(res.body.full_name).toBe("Nombre Actualizado");
    });

    it("debe retornar 500 si falla la actualizacion", async () => {
      chain.single.mockResolvedValue({ data: null, error: { message: "Update failed" } });

      const res = await request(app)
        .put("/api/users/uuid-1")
        .send({ full_name: "Test" });

      expect(res.status).toBe(500);
    });
  });

  describe("DELETE /api/users/:id", () => {
    it("debe eliminar un usuario y retornar 204", async () => {
      supabaseAdmin.auth.admin.deleteUser.mockResolvedValue({ error: null });

      const res = await request(app).delete("/api/users/uuid-1");

      expect(res.status).toBe(204);
      expect(supabaseAdmin.auth.admin.deleteUser).toHaveBeenCalledWith("uuid-1");
    });

    it("debe retornar 500 si falla la eliminacion", async () => {
      supabaseAdmin.auth.admin.deleteUser.mockResolvedValue({
        error: { message: "Delete failed" },
      });

      const res = await request(app).delete("/api/users/uuid-1");

      expect(res.status).toBe(500);
      expect(res.body.error).toBe("Delete failed");
    });
  });
});
