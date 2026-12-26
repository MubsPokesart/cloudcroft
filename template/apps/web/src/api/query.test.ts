import { describe, expect, it, vi } from "vitest";
import { createQueryClient } from "./query.ts";

describe("createQueryClient", () => {
  it.each([
    ["once more after a dropped connection", new TypeError("Failed to fetch"), 2],
    ["only once when the API answered with an error", new Error("502 Bad Gateway"), 1],
  ])("asks %s", async (_name, error, calls) => {
    const queryFn = vi.fn<() => Promise<string>>().mockRejectedValue(error);
    const queryClient = createQueryClient();
    await expect(
      queryClient.fetchQuery({ queryKey: ["story"], queryFn, retryDelay: 0 }),
    ).rejects.toBe(error);
    expect(queryFn).toHaveBeenCalledTimes(calls);
  });
});
