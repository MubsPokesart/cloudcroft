import { expect, it } from "vitest";
import { health } from "./health.ts";

it("reports ok", async () => {
  const response = await health.request("/");
  await expect(response.json()).resolves.toEqual({ status: "ok" });
});
