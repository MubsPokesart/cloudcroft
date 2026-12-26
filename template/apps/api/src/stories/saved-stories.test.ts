import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createSavedStories } from "./saved-stories.ts";

beforeEach(() => vi.useFakeTimers({ now: new Date("2026-01-02T03:04:05Z") }));
afterEach(() => vi.useRealTimers());

const story = { title: "Bun 1.0", note: "", url: "https://bun.sh/" };

it("lists newest first, and saving again edits in place", () => {
  const saved = createSavedStories();
  saved.save("1", story);
  vi.advanceTimersByTime(60_000);
  saved.save("2", story);
  vi.advanceTimersByTime(60_000);
  saved.save("1", { ...story, note: "Read the benchmarks" });

  expect(saved.list()).toEqual([
    { ...story, id: "2", savedAt: "2026-01-02T03:05:05.000Z" },
    { ...story, id: "1", savedAt: "2026-01-02T03:04:05.000Z", note: "Read the benchmarks" },
  ]);
});
