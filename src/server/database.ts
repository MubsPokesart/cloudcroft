import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { check } from "@/lib/check.ts";
import { MIGRATIONS } from "./migrations.ts";

const versionSchema = z.object({ user_version: z.number() });

/** Copies the database at version 3 to `app.db.v3`, for when a migration turns out to be a mistake. */
function copy(file: string, version: number): void {
  const target = `${file}.v${version}`;
  rmSync(target, { force: true });
  // A second connection, because SQLite cannot copy from inside the transaction that holds the lock.
  const reader = new DatabaseSync(file, { readOnly: true });
  try {
    reader.prepare("VACUUM INTO ?").run(target);
  } finally {
    reader.close();
  }
}

/** Applies the migrations this file has not had yet: all of them, or none if one fails. */
function migrate(database: DatabaseSync, file: string, migrations: readonly string[]): void {
  // Lock before reading the version, so two processes starting together cannot both migrate.
  database.exec("BEGIN IMMEDIATE");
  try {
    const row = database.prepare("PRAGMA user_version").get();
    const { user_version: version } = check("database version", versionSchema, row);
    if (version > migrations.length) {
      throw new Error(`The database is at version ${version}, newer than this code knows about.`);
    }
    const pending = migrations.slice(version);
    if (version > 0 && pending.length > 0) copy(file, version);
    for (const sql of pending) database.exec(sql);
    // Reads every row that points at another, so only when something changed.
    if (pending.length > 0 && database.prepare("PRAGMA foreign_key_check").all().length > 0) {
      throw new Error("A migration left rows that point at missing rows.");
    }
    database.exec(`PRAGMA user_version = ${migrations.length}`);
    database.exec("COMMIT");
  } catch (error) {
    // SQLite has already rolled back after some failures, such as a full disk.
    if (database.isTransaction) database.exec("ROLLBACK");
    throw error;
  }
}

/**
 * Opens the SQLite file at `file`, creating it if needed, and brings it up to date. `":memory:"`
 * gives a database that is gone once closed.
 */
export function openDatabase(file: string, migrations = MIGRATIONS): DatabaseSync {
  // Resolved first: Bun on Windows cannot create ".", the folder of a bare file name.
  if (file !== ":memory:") mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  // Foreign keys stay off while migrating: rebuilding a table would delete the rows that point at it.
  const database = new DatabaseSync(file, { timeout: 5000, enableForeignKeyConstraints: false });
  try {
    migrate(database, file, migrations);
    database.exec("PRAGMA foreign_keys = ON");
    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}
