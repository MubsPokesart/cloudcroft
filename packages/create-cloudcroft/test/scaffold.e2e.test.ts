/**
 * Packs create-cloudcroft exactly as npm would publish it, scaffolds a full-stack, a
 * `--sqlite` and a `--web-only` app from the tarball, then runs every gate each one ships with.
 * Slow (installs, builds, Playwright): run with `bun run test:e2e`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import type { CommandResult } from "../src/setup.ts";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "..");
const MINUTE = 60_000;
const GATES = [
  "format:check",
  "lint",
  "depcruise",
  "typecheck",
  "test",
  "build",
  "budget",
  "doctor",
  "e2e",
] as const;
/** Generated or installed directories that never reach the initial commit. */
const UNTRACKED_DIRS = new Set([".git", ".turbo", "dist", "node_modules", "test-results"]);
const TEMPLATE_TOKEN = /\bcroft\b/u;

interface Variant {
  readonly appName: string;
  readonly flags: readonly string[];
  readonly api: boolean;
  readonly database: boolean;
}

const VARIANTS: readonly Variant[] = [
  { appName: "full-app", flags: [], api: true, database: false },
  { appName: "sqlite-app", flags: ["--sqlite"], api: true, database: true },
  { appName: "web-app", flags: ["--web-only"], api: false, database: false },
];

/** `bun test` exports NODE_ENV=test, which would turn the apps' production builds into test builds. */
const CHILD_ENV = {
  ...Object.fromEntries(
    Object.entries(process.env).flatMap(([key, value]) =>
      key === "NODE_ENV" || value === undefined ? [] : [[key, value]],
    ),
  ),
  GIT_AUTHOR_NAME: "cloudcroft e2e",
  GIT_AUTHOR_EMAIL: "e2e@cloudcroft.invalid",
  GIT_COMMITTER_NAME: "cloudcroft e2e",
  GIT_COMMITTER_EMAIL: "e2e@cloudcroft.invalid",
};

let workDir = "";

function run(cwd: string, command: readonly string[]): CommandResult {
  const result = Bun.spawnSync([...command], {
    cwd,
    env: CHILD_ENV,
    stdout: "pipe",
    stderr: "pipe",
  });
  return {
    ok: result.exitCode === 0,
    output: `${result.stdout.toString()}${result.stderr.toString()}`.trim(),
  };
}

/** Fails with the command's output instead of a bare `false`. */
function expectSuccess(cwd: string, command: readonly string[]): string {
  const result = run(cwd, command);
  expect({ command: command.join(" "), output: result.ok ? "" : result.output }).toEqual({
    command: command.join(" "),
    output: "",
  });
  return result.output;
}

/** Paths whose name or text still carries the template's placeholder app name. */
function collectLeftovers(dir: string, root: string, found: string[]): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (UNTRACKED_DIRS.has(entry.name)) continue;
      if (TEMPLATE_TOKEN.test(entry.name)) found.push(path.relative(root, file));
      collectLeftovers(file, root, found);
      continue;
    }
    const bytes = readFileSync(file);
    const inText = !bytes.includes(0) && TEMPLATE_TOKEN.test(bytes.toString("utf8"));
    if (inText || TEMPLATE_TOKEN.test(entry.name)) found.push(path.relative(root, file));
  }
  return found;
}

function appDirOf(variant: Variant): string {
  return path.join(workDir, variant.appName);
}

function scaffoldApp(variant: Variant): string {
  const cli = path.join(workDir, "package", "src", "cli.ts");
  const output = expectSuccess(workDir, [
    process.execPath,
    cli,
    variant.appName,
    ...variant.flags,
    "--skip-skills",
  ]);
  expect(output).toContain("Done.");
  expect(output).not.toContain("warning:");
  return appDirOf(variant);
}

function expectFreshScaffold(variant: Variant, appDir: string): void {
  const exists = (relative: string) => existsSync(path.join(appDir, relative));
  expect({
    gitignore: exists(".gitignore"),
    packedGitignore: exists("gitignore"),
    hook: exists(".git/hooks/pre-commit"),
    verifySkill: exists(`.agents/skills/verify-${variant.appName}/SKILL.md`),
    api: exists("apps/api"),
    rpcBridge: exists("apps/web/src/api/client.ts"),
    database: exists("apps/api/src/db/database.ts"),
  }).toEqual({
    gitignore: true,
    packedGitignore: false,
    hook: true,
    verifySkill: true,
    api: variant.api,
    rpcBridge: variant.api,
    database: variant.database,
  });
  expect(collectLeftovers(appDir, appDir, [])).toEqual([]);
  const log = expectSuccess(appDir, ["git", "log", "--format=%s"]);
  expect(log).toBe(`chore: scaffold ${variant.appName} with create-cloudcroft`);
  expect(expectSuccess(appDir, ["git", "status", "--porcelain"])).toBe("");
}

beforeAll(() => {
  workDir = mkdtempSync(path.join(os.tmpdir(), "cloudcroft-e2e-"));
  expectSuccess(PACKAGE_DIR, [process.execPath, "pm", "pack", "--destination", workDir, "--quiet"]);
  const tarball = readdirSync(workDir).find((name) => name.endsWith(".tgz")) ?? "";
  expectSuccess(workDir, ["tar", "-xzf", tarball]);
}, 2 * MINUTE);

afterAll(() => {
  rmSync(workDir, { force: true, recursive: true, maxRetries: 5 });
});

for (const variant of VARIANTS) {
  describe(["create-cloudcroft", variant.appName, ...variant.flags].join(" "), () => {
    test(
      "scaffolds from the packed tarball, installs, hooks and commits",
      () => {
        expectFreshScaffold(variant, scaffoldApp(variant));
      },
      10 * MINUTE,
    );

    test.each(GATES)(
      "passes bun run %s",
      (gate) => {
        expectSuccess(appDirOf(variant), [process.execPath, "run", gate]);
      },
      10 * MINUTE,
    );

    // The app's own tests run on Node, which never had trouble with a file name without a folder.
    test.if(variant.database)("opens a bare database file name under Bun", () => {
      const module = path.join(appDirOf(variant), "apps/api/src/db/database.ts");
      const script = `const { openDatabase } = await import(${JSON.stringify(module)}); openDatabase("bare.db").close();`;
      expectSuccess(workDir, [process.execPath, "-e", script]);
      expect(existsSync(path.join(workDir, "bare.db"))).toBe(true);
    });

    test("keeps the working tree clean after every gate", () => {
      expect(expectSuccess(appDirOf(variant), ["git", "status", "--porcelain"])).toBe("");
    });
  });
}
