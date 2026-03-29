import { AuthService } from "./auth.service";
import { supabase } from "../../config/supabase";

jest.mock("../../config/supabase", () => ({
  supabase: {
    auth: {
      signUp: jest.fn(),
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      getUser: jest.fn(),
    },
  },
}));

const mockAuth = supabase.auth as jest.Mocked<typeof supabase.auth>;

describe("AuthService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("register", () => {
    it("debe registrar un usuario con email, password y full_name", async () => {
      const mockUser = { id: "uuid-1", email: "test@test.com" };
      (mockAuth.signUp as jest.Mock).mockResolvedValue({
        data: {
          user: mockUser,
          session: { access_token: "token-123" },
        },
        error: null,
      });

      const result = await AuthService.register({
        email: "test@test.com",
        password: "password123",
        full_name: "Test User",
      });

      expect(mockAuth.signUp).toHaveBeenCalledWith({
        email: "test@test.com",
        password: "password123",
        options: {
          data: { full_name: "Test User" },
        },
      });
      expect(result.data?.user).toEqual(mockUser);
      expect(result.error).toBeNull();
    });

    it("debe retornar error si el email ya esta registrado", async () => {
      (mockAuth.signUp as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: "User already registered" },
      });

      const result = await AuthService.register({
        email: "existe@test.com",
        password: "password123",
        full_name: "Existing",
      });

      expect(result.error).toBeTruthy();
      expect(result.data?.user).toBeNull();
    });
  });

  describe("login", () => {
    it("debe autenticar con email y password validos", async () => {
      const mockUser = { id: "uuid-1", email: "test@test.com" };
      (mockAuth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: {
          user: mockUser,
          session: { access_token: "token-456" },
        },
        error: null,
      });

      const result = await AuthService.login({
        email: "test@test.com",
        password: "password123",
      });

      expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
        email: "test@test.com",
        password: "password123",
      });
      expect(result.data?.session?.access_token).toBe("token-456");
      expect(result.error).toBeNull();
    });

    it("debe retornar error con credenciales invalidas", async () => {
      (mockAuth.signInWithPassword as jest.Mock).mockResolvedValue({
        data: { user: null, session: null },
        error: { message: "Invalid login credentials" },
      });

      const result = await AuthService.login({
        email: "test@test.com",
        password: "wrong",
      });

      expect(result.error).toBeTruthy();
    });
  });

  describe("logout", () => {
    it("debe cerrar la sesion del usuario", async () => {
      (mockAuth.signOut as jest.Mock).mockResolvedValue({ error: null });

      const result = await AuthService.logout();

      expect(mockAuth.signOut).toHaveBeenCalled();
      expect(result.error).toBeNull();
    });
  });

  describe("getUser", () => {
    it("debe retornar el usuario autenticado con un token valido", async () => {
      const mockUser = { id: "uuid-1", email: "test@test.com" };
      (mockAuth.getUser as jest.Mock).mockResolvedValue({
        data: { user: mockUser },
        error: null,
      });

      const result = await AuthService.getUser("token-valid");

      expect(mockAuth.getUser).toHaveBeenCalledWith("token-valid");
      expect(result.data?.user?.id).toBe("uuid-1");
    });

    it("debe retornar error con un token invalido", async () => {
      (mockAuth.getUser as jest.Mock).mockResolvedValue({
        data: { user: null },
        error: { message: "Invalid token" },
      });

      const result = await AuthService.getUser("token-invalid");

      expect(result.error).toBeTruthy();
    });
  });
});
