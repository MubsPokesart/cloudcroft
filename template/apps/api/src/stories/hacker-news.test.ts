import { afterEach, describe, expect, it, vi } from "vitest";
import savedResponse from "./hacker-news.fixture.json" with { type: "json" };
import { createStorySearch } from "./hacker-news.ts";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("createStorySearch", () => {
  it("reads a real saved response, linking text posts to their discussion", async () => {
    const fetchStub = vi.fn((_url: string) => Promise.resolve(Response.json(savedResponse)));
    vi.stubGlobal("fetch", fetchStub);
    const results = await createStorySearch("https://hn.test")("typescript & ask");

    const requested = new URL(String(fetchStub.mock.lastCall?.[0]));
    expect(requested.searchParams.get("query")).toBe("typescript & ask");
    expect(results.isStale).toBe(false);
    expect(results.stories).toHaveLength(4);
    expect(results.stories[1]).toEqual({
      id: "45063874",
      title: "Show HN: Sosumi.ai – Convert Apple Developer docs to AI-readable Markdown",
      url: "https://sosumi.ai/",
      points: 133,
      commentCount: 72,
      postedAt: "2025-08-29T13:30:16Z",
    });
    expect(results.stories[2]?.url).toBe("https://news.ycombinator.com/item?id=43456328");
  });

  it("marks earlier results as stale when Hacker News changes its answer", async () => {
    vi.useFakeTimers();
    const fetchStub = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json(savedResponse))
      .mockResolvedValueOnce(Response.json({ results: [] }));
    vi.stubGlobal("fetch", fetchStub);
    vi.spyOn(console, "warn").mockReturnValue();
    const search = createStorySearch("https://hn.test");
    const first = await search("typescript");
    vi.advanceTimersByTime(600_000);
    await expect(search("typescript")).resolves.toEqual({ ...first, isStale: true });
  });
});
