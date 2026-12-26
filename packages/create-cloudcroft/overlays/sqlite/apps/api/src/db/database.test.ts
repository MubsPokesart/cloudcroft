import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Worker } from "node:worker_threads";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openDatabase } from "./database.ts";

const CREATE_AUTHORS = "CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL) STRICT";
const CREATE_BOOKS =
  "CREATE TABLE books (author_id INTEGER NOT NULL REFERENCES authors (id) ON DELETE CASCADE) STRICT";

let folder = "";
let file = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(os.tmpdir(), "croft-db-"));
  file = path.join(folder, "new", "app.db");
});
afterEach(() => rmSync(folder, { recursive: true, force: true }));

/** Opens the file, runs `sql`, returns the rows and closes it again, like one run of the API. */
function query(migrations: readonly string[], sql: string) {
  const database = openDatabase(file, migrations);
  try {
    return database.prepare(sql).all();
  } finally {
    database.close();
  }
}

describe("openDatabase", () => {
  it("applies only the migrations an existing file has not had", () => {
    query([CREATE_AUTHORS], "INSERT INTO authors (name) VALUES ('Ada')");
    const addCountry = "ALTER TABLE authors ADD COLUMN country TEXT NOT NULL DEFAULT 'unknown'";
    expect(query([CREATE_AUTHORS, addCountry], "SELECT name, country FROM authors")).toMatchObject([
      { name: "Ada", country: "unknown" },
    ]);
  });

  it("changes nothing when a migration fails", () => {
    query([CREATE_AUTHORS], "INSERT INTO authors (name) VALUES ('Ada')");
    const dropThenBreak = [CREATE_AUTHORS, "DROP TABLE authors", "NOT SQL"];
    expect(() => query(dropThenBreak, "SELECT 1")).toThrow(/syntax error/u);
    expect(query([CREATE_AUTHORS], "SELECT name FROM authors")).toMatchObject([{ name: "Ada" }]);
  });

  it("keeps rows that point at a table while that table is rebuilt", () => {
    query([CREATE_AUTHORS, CREATE_BOOKS], "INSERT INTO authors (name) VALUES ('Ada')");
    query([CREATE_AUTHORS, CREATE_BOOKS], "INSERT INTO books VALUES (1)");
    const rebuildAuthors = `
      CREATE TABLE next (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE) STRICT;
      INSERT INTO next SELECT id, name FROM authors;
      DROP TABLE authors;
      ALTER TABLE next RENAME TO authors`;
    const migrations = [CREATE_AUTHORS, CREATE_BOOKS, rebuildAuthors];
    expect(query(migrations, "SELECT author_id FROM books")).toHaveLength(1);
    expect(() => query(migrations, "INSERT INTO books VALUES (2)")).toThrow(/FOREIGN KEY/u);
  });

  it("waits while another process sets up the same new file", async () => {
    mkdirSync(path.dirname(file), { recursive: true });
    const holdLock = `
      const { parentPort, workerData } = require("node:worker_threads");
      const { DatabaseSync } = require("node:sqlite");
      const database = new DatabaseSync(workerData);
      database.exec("BEGIN IMMEDIATE");
      parentPort.postMessage("locked");
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 300);
      database.exec("COMMIT");
      database.close();`;
    const other = new Worker(holdLock, { eval: true, workerData: file });
    await once(other, "message");
    expect(query([CREATE_AUTHORS], "SELECT name FROM authors")).toStrictEqual([]);
    await other.terminate();
  });

  it("refuses a file written by newer code", () => {
    query([CREATE_AUTHORS, CREATE_BOOKS], "SELECT 1");
    expect(() => query([CREATE_AUTHORS], "SELECT 1")).toThrow(/newer than this code/u);
  });
});
