import { afterEach, beforeEach, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { scaffold, type Stack } from "../src/scaffold.ts";

let folder = "";

beforeEach(() => {
  folder = mkdtempSync(path.join(os.tmpdir(), "cloudcroft-scaffold-"));
});
afterEach(() => rmSync(folder, { force: true, recursive: true }));

/** Files of a freshly stamped app matching `pattern`, minus `bun.lock`, which the install rewrites. */
function filesMentioning(stack: Stack, pattern: RegExp): string[] {
  const targetDir = path.join(folder, stack);
  scaffold({ appName: "shop", targetDir, stack });
  return readdirSync(targetDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "bun.lock")
    .map((entry) => path.join(entry.parentPath, entry.name))
    .filter((file) => pattern.test(file) || pattern.test(readFileSync(file, "utf8")))
    .map((file) => path.relative(targetDir, file).replaceAll("\\", "/"));
}

const DATABASE = /sqlite|database|migration/iu;
const API = /apps\/api|8787|apiClient|localhost:8790/u;

test("an app without SQLite carries no trace of it", () => {
  expect(filesMentioning("full-stack", DATABASE)).toEqual([]);
  expect(filesMentioning("web-only", DATABASE)).toEqual([]);
  expect(filesMentioning("full-stack-sqlite", DATABASE)).toContain("apps/api/src/db/migrations.ts");
}, 60_000);

test("a web-only app mentions the API only in lint rules and folder walls", () => {
  const elsewhere = filesMentioning("web-only", API).filter((file) => !file.startsWith("tools/"));
  expect(elsewhere).toEqual([".dependency-cruiser.cjs"]);
}, 60_000);
