import { afterEach, describe, expect, it, vi } from "vitest";
import { createRoutes } from "../index.ts";
import type { SearchStories } from "../stories/hacker-news.ts";
import { createSavedStories } from "../stories/saved-stories.ts";

afterEach(() => vi.restoreAllMocks());

const nothingFound: SearchStories = () =>
  Promise.resolve({ stories: [], fetchedAt: "2026-01-02T03:04:05.000Z", isStale: false });

function createTestRoutes(searchStories: SearchStories = nothingFound) {
  return createRoutes({ searchStories, savedStories: createSavedStories() });
}

describe("GET /api/stories", () => {
  it("searches for the trimmed text", async () => {
    const searchStories = vi.fn<SearchStories>(nothingFound);
    const response = await createTestRoutes(searchStories).request("/api/stories?q=%20bun%20");
    expect(response.status).toBe(200);
    expect(searchStories).toHaveBeenCalledExactlyOnceWith("bun");
  });

  it("rejects an empty search", async () => {
    const response = await createTestRoutes().request("/api/stories?q=%20");
    expect(response.status).toBe(400);
  });

  it("answers 502 without leaking details when Hacker News is down", async () => {
    vi.spyOn(console, "error").mockReturnValue();
    const routes = createTestRoutes(() => Promise.reject(new Error("HTTP 503 for https://hn")));
    const response = await routes.request("/api/stories?q=bun");
    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toEqual({ error: "Hacker News did not answer." });
  });
});

describe("/api/saved-stories", () => {
  const story = { title: "Bun 1.0", note: "Read later", url: "https://bun.sh/" };

  function put(routes: ReturnType<typeof createTestRoutes>, id: string, body: unknown) {
    return routes.request(`/api/saved-stories/${id}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  it("saves, lists and removes a story, and removing twice is harmless", async () => {
    const routes = createTestRoutes();
    expect((await put(routes, "42", story)).status).toBe(200);
    const listed = await routes.request("/api/saved-stories");
    await expect(listed.json()).resolves.toMatchObject([{ ...story, id: "42" }]);

    const remove = () => routes.request("/api/saved-stories/42", { method: "DELETE" });
    expect((await remove()).status).toBe(204);
    expect((await remove()).status).toBe(204);
    const emptied = await routes.request("/api/saved-stories");
    await expect(emptied.json()).resolves.toEqual([]);
  });

  it("rejects unsafe links and ids that are not Hacker News ids", async () => {
    const routes = createTestRoutes();
    expect((await put(routes, "42", { ...story, url: "javascript:alert(1)" })).status).toBe(400);
    expect((await put(routes, "abc", story)).status).toBe(400);
  });
});
