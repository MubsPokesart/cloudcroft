import { mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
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

  it("copies the file before changing it, and only then", () => {
    query([CREATE_AUTHORS], "INSERT INTO authors (name) VALUES ('Ada')");
    query([CREATE_AUTHORS], "SELECT 1");
    expect(readdirSync(path.dirname(file))).toEqual(["app.db"]);

    const migrations = [CREATE_AUTHORS, "DELETE FROM authors"];
    // A copy left by an earlier try is out of date, so it is replaced.
    writeFileSync(`${file}.v1`, "old");
    expect(query(migrations, "SELECT name FROM authors")).toEqual([]);
    file = `${file}.v1`;
    expect(query([CREATE_AUTHORS], "SELECT name FROM authors")).toMatchObject([{ name: "Ada" }]);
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

  it("refuses a file written by newer code", () => {
    query([CREATE_AUTHORS, CREATE_BOOKS], "SELECT 1");
    expect(() => query([CREATE_AUTHORS], "SELECT 1")).toThrow(/newer than this code/u);
  });
});
