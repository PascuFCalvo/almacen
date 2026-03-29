import request from "supertest";
import { app } from "../../app";
import { AuthService } from "./auth.service";

jest.mock("./auth.service");
jest.mock("../../config/supabase", () => ({
  supabase: {
    auth: { signUp: jest.fn(), signInWithPassword: jest.fn(), signOut: jest.fn(), getUser: jest.fn() },
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    }),
  },
  supabaseAdmin: {
    from: jest.fn().mockReturnValue({
      select: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      single: jest.fn().mockResolvedValue({ data: null, error: null }),
      order: jest.fn().mockResolvedValue({ data: [], error: null }),
    }),
    auth: { admin: { createUser: jest.fn(), deleteUser: jest.fn() } },
  },
}));

const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;

describe("Auth Controller", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("POST /api/auth/register", () => {
    it("debe registrar un usuario y retornar 201", async () => {
      mockAuthService.register.mockResolvedValue({
        data: {
          user: { id: "uuid-1", email: "test@test.com" } as any,
          session: { access_token: "token-123" } as any,
        },
        error: null,
      });

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "test@test.com",
          password: "password123",
          full_name: "Test User",
        });

      expect(response.status).toBe(201);
      expect(response.body.user.email).toBe("test@test.com");
      expect(response.body.token).toBe("token-123");
    });

    it("debe retornar 400 si faltan campos obligatorios", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({ email: "test@test.com" });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty("error");
    });

    it("debe retornar 409 si el email ya existe", async () => {
      mockAuthService.register.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: "User already registered" } as any,
      });

      const response = await request(app)
        .post("/api/auth/register")
        .send({
          email: "existe@test.com",
          password: "password123",
          full_name: "Existing",
        });

      expect(response.status).toBe(409);
    });
  });

  describe("POST /api/auth/login", () => {
    it("debe autenticar y retornar token", async () => {
      mockAuthService.login.mockResolvedValue({
        data: {
          user: { id: "uuid-1", email: "test@test.com" } as any,
          session: { access_token: "token-456" } as any,
        },
        error: null,
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@test.com", password: "password123" });

      expect(response.status).toBe(200);
      expect(response.body.token).toBe("token-456");
      expect(response.body.user.email).toBe("test@test.com");
    });

    it("debe retornar 400 si faltan campos", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@test.com" });

      expect(response.status).toBe(400);
    });

    it("debe retornar 401 con credenciales invalidas", async () => {
      mockAuthService.login.mockResolvedValue({
        data: { user: null, session: null },
        error: { message: "Invalid login credentials" } as any,
      });

      const response = await request(app)
        .post("/api/auth/login")
        .send({ email: "test@test.com", password: "wrong" });

      expect(response.status).toBe(401);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("debe cerrar sesion y retornar 200", async () => {
      mockAuthService.logout.mockResolvedValue({ error: null });

      const response = await request(app).post("/api/auth/logout");

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Sesion cerrada");
    });
  });
});
