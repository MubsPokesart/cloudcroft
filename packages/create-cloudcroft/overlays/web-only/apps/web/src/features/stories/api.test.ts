import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { storiesApi } from "./api.ts";

const STORY = { title: "Bun 1.0", note: "", url: "https://bun.sh/" };
const signal = AbortSignal.timeout(10_000);

beforeEach(() => vi.useFakeTimers({ toFake: ["Date"] }));
afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
});

describe("storiesApi", () => {
  it("lists the newest first, updates a story in place and ignores other settings", async () => {
    localStorage.setItem("theme", '"dark"');
    await storiesApi.save("1", STORY);
    vi.advanceTimersByTime(1000);
    await storiesApi.save("2", STORY);
    vi.advanceTimersByTime(1000);
    await storiesApi.save("1", { ...STORY, note: "Read it" });
    await expect(storiesApi.listSaved(signal)).resolves.toMatchObject([
      { id: "2", note: "" },
      { id: "1", note: "Read it" },
    ]);
    await storiesApi.remove("2");
    await expect(storiesApi.listSaved(signal)).resolves.toMatchObject([{ id: "1" }]);
  });

  it("refuses a story it could not read back", async () => {
    await storiesApi.save("1", STORY);
    await expect(storiesApi.save("not-a-number", STORY)).rejects.toThrow("Unknown story.");
    await expect(storiesApi.listSaved(signal)).resolves.toHaveLength(1);
  });

  it.each([
    { id: "1", title: "From an older version" },
    { ...STORY, id: "2", savedAt: "2026-01-02T03:04:05Z" },
  ])("leaves out an entry it cannot trust, and refuses to replace it: %j", async (entry) => {
    const stored = JSON.stringify(entry);
    localStorage.setItem("saved-story:1", stored);
    await storiesApi.save("3", STORY);
    await expect(storiesApi.listSaved(signal)).resolves.toMatchObject([{ id: "3" }]);
    await expect(storiesApi.save("1", STORY)).rejects.toThrow("saved-story:1");
    expect(localStorage.getItem("saved-story:1")).toBe(stored);
  });
});
