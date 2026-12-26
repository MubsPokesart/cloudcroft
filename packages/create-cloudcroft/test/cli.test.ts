import { describe, expect, test } from "bun:test";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { parseCli } from "../src/cli.ts";
import { parseIgnoreRules, substituteName } from "../src/scaffold.ts";
import { runSetup, type SetupStep } from "../src/setup.ts";

describe("parseCli", () => {
  test("asks about SQLite and skills when no flag decides", () => {
    expect(parseCli(["my-app"])).toEqual({
      kind: "scaffold",
      options: { appName: "my-app", stack: "ask", skills: "ask" },
    });
  });

  test("reads the stack and skill flags", () => {
    expect(parseCli(["my-app", "--web-only", "--skip-skills"])).toEqual({
      kind: "scaffold",
      options: { appName: "my-app", stack: "web-only", skills: "skip" },
    });
    expect(parseCli(["my-app", "--sqlite"])).toMatchObject({
      options: { stack: "full-stack-sqlite" },
    });
    expect(parseCli(["my-app", "--no-sqlite"])).toMatchObject({ options: { stack: "full-stack" } });
    expect(parseCli(["my-app", "--skills"])).toMatchObject({ options: { skills: "install" } });
  });

  test.each([["My-App"], ["1app"], ["my_app"], ["con"], ["lpt1"]])(
    "rejects the app name %p",
    (name) => {
      expect(parseCli([name])).toMatchObject({ kind: "exit", code: 1 });
    },
  );

  test("rejects conflicting flags, unknown options and extra names", () => {
    expect(parseCli(["a", "--skills", "--skip-skills"])).toMatchObject({ kind: "exit", code: 1 });
    expect(parseCli(["a", "--sqlite", "--no-sqlite"])).toMatchObject({ kind: "exit", code: 1 });
    expect(parseCli(["a", "--web-only", "--sqlite"])).toMatchObject({ kind: "exit", code: 1 });
    expect(parseCli(["a", "--bogus"])).toMatchObject({ kind: "exit", code: 1 });
    expect(parseCli(["a", "b"])).toMatchObject({ kind: "exit", code: 1 });
    expect(parseCli([])).toMatchObject({ kind: "exit", code: 1 });
  });

  test("prints help with a zero exit code", () => {
    expect(parseCli(["--help"])).toMatchObject({ kind: "exit", code: 0 });
  });
});

describe("parseIgnoreRules", () => {
  test("splits directories from file globs and skips comments and negations", () => {
    const rules = parseIgnoreRules("node_modules/\n/dist/\n*.log\n# note\n!keep.log\n.env\n");
    expect([...rules.dirs].toSorted()).toEqual([".git", "dist", "node_modules"]);
    const ignored = ["debug.log", ".env", "keep.log", "app.ts"].map((name) =>
      rules.files.some((pattern) => pattern.test(name)),
    );
    expect(ignored).toEqual([true, true, true, false]);
  });
});

describe("substituteName", () => {
  test("renames the whole-word template name in contents and paths only", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "cloudcroft-substitute-"));
    try {
      writeFileSync(path.join(dir, "verify-croft.md"), "@croft/web, built with cloudcroft\n");
      substituteName(dir, "shop");
      expect(readdirSync(dir)).toEqual(["verify-shop.md"]);
      expect(readFileSync(path.join(dir, "verify-shop.md"), "utf8")).toBe(
        "@shop/web, built with cloudcroft\n",
      );
    } finally {
      rmSync(dir, { force: true, recursive: true });
    }
  });
});

function step(label: string, required: boolean): SetupStep {
  return { label, command: [label], required };
}

describe("runSetup", () => {
  test("collects optional failures as warnings and keeps going", () => {
    const ran: string[] = [];
    const warnings = runSetup(
      "/app",
      [step("skills", false), step("format", true)],
      (_cwd, [label = ""]) => {
        ran.push(label);
        return { ok: label !== "skills", output: "offline" };
      },
      () => {},
    );
    expect(ran).toEqual(["skills", "format"]);
    expect(warnings).toEqual(["skills failed (skills):\noffline"]);
  });

  test("stops at the first required failure", () => {
    const ran: string[] = [];
    const run = () =>
      runSetup(
        "/app",
        [step("install", true), step("format", true)],
        (_cwd, [label = ""]) => {
          ran.push(label);
          return { ok: false, output: "no network" };
        },
        () => {},
      );
    expect(run).toThrow("install failed (install):\nno network");
    expect(ran).toEqual(["install"]);
  });
});
