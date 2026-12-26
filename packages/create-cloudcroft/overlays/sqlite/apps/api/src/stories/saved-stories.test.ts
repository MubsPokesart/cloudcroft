import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { openDatabase } from "../db/database.ts";
import { createSavedStories } from "./saved-stories.ts";

let folder = "";
let database: DatabaseSync;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-01-02T03:04:05Z") });
  folder = mkdtempSync(path.join(os.tmpdir(), "croft-stories-"));
  database = openDatabase(path.join(folder, "app.db"));
});
afterEach(() => {
  vi.useRealTimers();
  database.close();
  rmSync(folder, { recursive: true, force: true });
});

const story = { title: "Bun 1.0", note: "", url: "https://bun.sh/" };

it("lists newest first, edits in place, and keeps everything across a restart", () => {
  const saved = createSavedStories(database);
  saved.save("1", story);
  vi.advanceTimersByTime(60_000);
  saved.save("2", story);
  saved.save("3", story);
  saved.remove("3");
  vi.advanceTimersByTime(60_000);
  saved.save("1", { ...story, note: "Read the benchmarks" });

  database.close();
  database = openDatabase(path.join(folder, "app.db"));
  expect(createSavedStories(database).list()).toEqual([
    { ...story, id: "2", savedAt: "2026-01-02T03:05:05.000Z" },
    { ...story, id: "1", savedAt: "2026-01-02T03:04:05.000Z", note: "Read the benchmarks" },
  ]);
});

it("refuses to hand out a stored row that no longer fits the schema", () => {
  const saved = createSavedStories(database);
  saved.save("1", story);
  database.exec("UPDATE saved_stories SET url = 'javascript:alert(1)'");
  expect(() => saved.list()).toThrow(/saved_stories rows/u);
});
