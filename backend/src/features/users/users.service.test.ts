import { UsersService } from "./users.service";
import { supabase } from "../../config/supabase";
import { CreateProfileDto, UpdateProfileDto } from "./users.model";

jest.mock("../../config/supabase", () => ({
  supabase: {
    from: jest.fn(),
  },
}));

const mockFrom = supabase.from as jest.Mock;

function mockChain(resolved: { data: unknown; error: unknown }) {
  const chain: Record<string, jest.Mock> = {};
  chain.select = jest.fn().mockReturnValue(chain);
  chain.insert = jest.fn().mockReturnValue(chain);
  chain.update = jest.fn().mockReturnValue(chain);
  chain.delete = jest.fn().mockReturnValue(chain);
  chain.eq = jest.fn().mockReturnValue(chain);
  chain.single = jest.fn().mockResolvedValue(resolved);
  chain.order = jest.fn().mockResolvedValue(resolved);
  mockFrom.mockReturnValue(chain);
  return chain;
}

describe("UsersService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("getById", () => {
    it("debe retornar un perfil por su id", async () => {
      const mockProfile = {
        id: "uuid-123",
        full_name: "Juan Perez",
        role: "almacenero",
        phone: "612345678",
        avatar_url: null,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      };
      mockChain({ data: mockProfile, error: null });

      const result = await UsersService.getById("uuid-123");

      expect(mockFrom).toHaveBeenCalledWith("profiles");
      expect(result.data).toEqual(mockProfile);
      expect(result.error).toBeNull();
    });

    it("debe retornar error si el perfil no existe", async () => {
      mockChain({ data: null, error: { message: "Not found", code: "PGRST116" } });

      const result = await UsersService.getById("uuid-inexistente");

      expect(result.data).toBeNull();
      expect(result.error).toBeTruthy();
    });
  });

  describe("getAll", () => {
    it("debe retornar todos los perfiles", async () => {
      const mockProfiles = [
        { id: "uuid-1", full_name: "Juan", role: "admin" },
        { id: "uuid-2", full_name: "Ana", role: "almacenero" },
      ];
      mockChain({ data: mockProfiles, error: null });

      const result = await UsersService.getAll();

      expect(mockFrom).toHaveBeenCalledWith("profiles");
      expect(result.data).toHaveLength(2);
    });
  });

  describe("create", () => {
    it("debe crear un perfil con los datos proporcionados", async () => {
      const dto: CreateProfileDto = {
        full_name: "Carlos Lopez",
        role: "supervisor",
        phone: "698765432",
      };
      const mockCreated = { id: "uuid-new", ...dto, avatar_url: null };
      mockChain({ data: mockCreated, error: null });

      const result = await UsersService.create("uuid-new", dto);

      expect(mockFrom).toHaveBeenCalledWith("profiles");
      expect(result.data).toEqual(mockCreated);
      expect(result.error).toBeNull();
    });
  });

  describe("update", () => {
    it("debe actualizar un perfil existente", async () => {
      const dto: UpdateProfileDto = { full_name: "Juan Actualizado" };
      const mockUpdated = {
        id: "uuid-123",
        full_name: "Juan Actualizado",
        role: "almacenero",
      };
      mockChain({ data: mockUpdated, error: null });

      const result = await UsersService.update("uuid-123", dto);

      expect(mockFrom).toHaveBeenCalledWith("profiles");
      expect(result.data?.full_name).toBe("Juan Actualizado");
    });
  });

  describe("delete", () => {
    it("debe eliminar un perfil por su id", async () => {
      mockChain({ data: null, error: null });

      const result = await UsersService.delete("uuid-123");

      expect(mockFrom).toHaveBeenCalledWith("profiles");
      expect(result.error).toBeNull();
    });
  });
});
