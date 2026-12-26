import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, expect, it } from "vitest";
import { openDatabase } from "../db/database.ts";
import { createSavedStories } from "./saved-stories.ts";

let folder = "";
let database: DatabaseSync;

beforeEach(() => {
  folder = mkdtempSync(path.join(os.tmpdir(), "croft-stories-"));
  database = openDatabase(path.join(folder, "app.db"));
});
afterEach(() => {
  database.close();
  rmSync(folder, { recursive: true, force: true });
});

const story = { title: "Bun 1.0", note: "Read later", url: "https://bun.sh/" };

it("keeps saved and removed stories across a restart", () => {
  const saved = createSavedStories(database);
  const kept = saved.save("1", story);
  saved.save("2", story);
  saved.remove("2");

  database.close();
  database = openDatabase(path.join(folder, "app.db"));
  expect(createSavedStories(database).list()).toEqual([kept]);
});

it("fails a save that another program keeps from being stored", () => {
  database.exec("PRAGMA busy_timeout = 0");
  const saved = createSavedStories(database);
  const reader = new DatabaseSync(path.join(folder, "app.db"));
  try {
    reader.exec("BEGIN");
    reader.prepare("SELECT * FROM saved_stories").all();
    expect(() => saved.save("1", story)).toThrow(/locked/u);
  } finally {
    reader.close();
  }
  expect(saved.list()).toEqual([]);
});

it("refuses to hand out a stored row that no longer fits the schema", () => {
  const saved = createSavedStories(database);
  saved.save("1", story);
  database.exec("UPDATE saved_stories SET url = 'javascript:alert(1)'");
  expect(() => saved.list()).toThrow(/saved_stories rows/u);
});
