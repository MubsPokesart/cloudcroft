import { describe, expect, it } from "vitest";
import { routes } from "../index.ts";

describe("GET /api/greetings", () => {
  it("greets the requested name", async () => {
    const response = await routes.request("/api/greetings?name=Ada");
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ message: "Hello, Ada!", name: "Ada" });
  });

  it("defaults to greeting the world", async () => {
    const response = await routes.request("/api/greetings");
    await expect(response.json()).resolves.toEqual({ message: "Hello, world!", name: "world" });
  });

  it("rejects names longer than 64 characters", async () => {
    const response = await routes.request(`/api/greetings?name=${"x".repeat(65)}`);
    expect(response.status).toBe(400);
  });
});

describe("POST /api/greetings", () => {
  it("creates a greeting from a validated JSON body", async () => {
    const response = await routes.request("/api/greetings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "  Grace " }),
    });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ message: "Hello, Grace!", name: "Grace" });
  });

  it("rejects a body without a name", async () => {
    const response = await routes.request("/api/greetings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    });
    expect(response.status).toBe(400);
  });
});

describe("GET /api/health", () => {
  it("reports ok", async () => {
    const response = await routes.request("/api/health");
    await expect(response.json()).resolves.toEqual({ status: "ok" });
  });
});
