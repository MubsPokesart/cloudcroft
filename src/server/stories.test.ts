import { afterEach, expect, it, vi } from "vitest";
import hackerNewsAnswer from "../../e2e/hacker-news.json" with { type: "json" };
import { createApi } from "./api.ts";
import { openDatabase } from "./database.ts";

const STORY = { id: "1", title: "Bun 1.0", url: "https://bun.sh/" };

function createClient() {
  const api = createApi(openDatabase(":memory:"));
  const send = (method: string, path: string, body?: unknown) =>
    api.request(`/api/stories${path}`, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  return { send, list: async (): Promise<unknown> => (await send("GET", "")).json() };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("saves, notes and removes a story, and saving again keeps the note", async () => {
  const { send, list } = createClient();
  await send("POST", "", STORY);
  await send("PATCH", "/1", { note: "  Read the benchmarks " });
  expect((await send("POST", "", STORY)).status).toBe(204);
  await expect(list()).resolves.toMatchObject([{ ...STORY, note: "Read the benchmarks" }]);

  await send("DELETE", "/1");
  expect((await send("DELETE", "/1")).status).toBe(204);
  expect((await send("PATCH", "/1", { note: "Too late" })).status).toBe(404);
  await expect(list()).resolves.toEqual([]);
});

it.each([
  ["nothing", {}],
  ["an unsafe link", { ...STORY, url: "javascript:alert(1)" }],
  ["an id that is not from Hacker News", { ...STORY, id: "../1" }],
])("refuses to save %s", async (_name, body) => {
  expect((await createClient().send("POST", "", body)).status).toBe(400);
});

it("reads a real Hacker News answer, linking text posts to their discussion", async () => {
  vi.stubGlobal("fetch", () => Promise.resolve(Response.json(hackerNewsAnswer)));
  const found: unknown = await (await createClient().send("GET", "/search?q=typescript")).json();
  expect(found).toHaveLength(4);
  expect(found).toMatchObject([
    {},
    { id: "45063874", url: "https://sosumi.ai/", points: 133, comments: 72 },
    { url: "https://news.ycombinator.com/item?id=43456328" },
    {},
  ]);
});

it.each([
  ["is down", () => Promise.resolve(new Response("no", { status: 503 }))],
  ["cannot be reached", () => Promise.reject(new TypeError("fetch failed"))],
  ["changed its answer", () => Promise.resolve(Response.json({ results: [] }))],
])("says so when Hacker News %s", async (_name, answer) => {
  vi.stubGlobal("fetch", answer);
  vi.spyOn(console, "error").mockReturnValue();
  const response = await createClient().send("GET", "/search?q=bun");
  expect(response.status).toBe(502);
  await expect(response.text()).resolves.toBe("Hacker News did not answer.");
});
