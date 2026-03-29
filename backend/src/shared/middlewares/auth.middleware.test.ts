import { Request, Response, NextFunction } from "express";
import { authMiddleware } from "./auth.middleware";
import { AuthService } from "../../features/auth/auth.service";

jest.mock("../../features/auth/auth.service");

const mockAuthService = AuthService as jest.Mocked<typeof AuthService>;

function createMockReqRes(authHeader?: string) {
  const req = {
    headers: { authorization: authHeader },
  } as unknown as Request;
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn(),
  } as unknown as Response;
  const next = jest.fn() as NextFunction;
  return { req, res, next };
}

describe("authMiddleware", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("debe retornar 401 si no hay header Authorization", async () => {
    const { req, res, next } = createMockReqRes();

    await authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error: "Token no proporcionado" });
    expect(next).not.toHaveBeenCalled();
  });

  it("debe retornar 401 si el token es invalido", async () => {
    const { req, res, next } = createMockReqRes("Bearer invalid-token");

    mockAuthService.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "Invalid token" },
    } as any);

    await authMiddleware(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it("debe llamar next() y adjuntar el usuario si el token es valido", async () => {
    const mockUser = { id: "uuid-1", email: "test@test.com" };
    const { req, res, next } = createMockReqRes("Bearer valid-token");

    mockAuthService.getUser.mockResolvedValue({
      data: { user: mockUser },
      error: null,
    } as any);

    await authMiddleware(req, res, next);

    expect(next).toHaveBeenCalled();
    expect((req as any).user).toEqual(mockUser);
  });
});
