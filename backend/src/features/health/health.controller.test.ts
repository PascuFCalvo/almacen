import request from "supertest";
import { app } from "../../app";

describe("GET /api/health", () => {
  it("debe retornar status 200 con estado ok", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty("status", "ok");
    expect(response.body).toHaveProperty("timestamp");
  });

  it("debe retornar un timestamp ISO valido", async () => {
    const response = await request(app).get("/api/health");

    const timestamp = new Date(response.body.timestamp);
    expect(timestamp.toISOString()).toBe(response.body.timestamp);
  });
});
