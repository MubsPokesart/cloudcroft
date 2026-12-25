import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";

import { parseJson } from "@croft/core/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

const TEMPLATE_ROOT = path.resolve(import.meta.dirname, "../../../..");
const FIXTURES = path.resolve(import.meta.dirname, "../fixtures");
const OXLINT_BIN = path.join(TEMPLATE_ROOT, "node_modules/oxlint/bin/oxlint");

const configSchema = z.looseObject({
  jsPlugins: z.array(z.string()),
  ignorePatterns: z.array(z.string()).optional(),
});

const reportSchema = z.object({
  diagnostics: z.array(z.looseObject({ code: z.string().optional(), filename: z.string() })),
});

const UNUSED_DIRECTIVE = "unused-disable-directive";

const BAD_EXPECTATIONS = {
  "raw-effects.tsx": ["dune(no-raw-effects)"],
  "raw-fetch.ts": ["dune(no-raw-fetch)"],
  "raw-ui.tsx": ["dune(no-raw-ui-elements)"],
  "raw-timers.ts": ["dune(no-raw-timers)"],
  "raw-env.ts": ["dune(no-raw-env-and-console)", "dune(no-raw-env-and-console)"],
  "casts.ts": ["dune(no-as-casts)"],
  "json.ts": ["dune(no-unvalidated-json-parse)"],
  "comments.ts": ["dune(no-low-value-comments)"],
  "suppressions.ts": ["dune(strict-suppression-format)"],
  "unused-suppression.ts": [UNUSED_DIRECTIVE],
  "api-path.ts": ["local(no-hardcoded-api-paths)"],
  "raw-input.ts": ["local(no-unvalidated-api-input)"],
  "empty-catch.ts": ["eslint(no-empty)"],
} satisfies Record<string, string[]>;

let configPath = "";
let workDir = "";

function writeFixtureConfig(): string {
  const raw = readFileSync(path.join(TEMPLATE_ROOT, ".oxlintrc.json"), "utf8");
  const parsed = parseJson("template .oxlintrc.json", configSchema, raw);
  if (!parsed.ok) throw parsed.error;
  const config = parsed.value;
  const resolveFromTemplate = createRequire(path.join(TEMPLATE_ROOT, "package.json")).resolve;
  const jsPlugins = config.jsPlugins.map((plugin) =>
    plugin.startsWith(".") ? path.join(TEMPLATE_ROOT, plugin) : resolveFromTemplate(plugin),
  );
  const { ignorePatterns: _ignored, ...rest } = config;
  const target = path.join(workDir, ".oxlintrc.json");
  writeFileSync(target, JSON.stringify({ ...rest, jsPlugins }));
  return target;
}

function lint(directory: string): Map<string, string[]> {
  const run = spawnSync(
    process.execPath,
    [OXLINT_BIN, "-c", configPath, "--disable-nested-config", "--format", "json", directory],
    { cwd: FIXTURES, encoding: "utf8" },
  );
  const report = parseJson("oxlint json report", reportSchema, run.stdout);
  if (!report.ok) throw new Error(`oxlint produced no report:\n${run.stdout}\n${run.stderr}`);
  const byFile = new Map<string, string[]>();
  for (const { code, filename } of report.value.diagnostics) {
    const name = path.basename(filename);
    byFile.set(name, [...(byFile.get(name) ?? []), code ?? UNUSED_DIRECTIVE].toSorted());
  }
  return byFile;
}

describe("oxlint CLI with the real template config", () => {
  beforeAll(() => {
    workDir = mkdtempSync(path.join(tmpdir(), "croft-oxlint-"));
    configPath = writeFixtureConfig();
  });

  afterAll(() => {
    rmSync(workDir, { recursive: true, force: true });
  });

  it("flags every bad fixture with exactly its rule", () => {
    const actual = Object.fromEntries(lint("bad"));
    const expected = Object.fromEntries(
      Object.entries(BAD_EXPECTATIONS).map(([file, codes]) => [file, codes.toSorted()]),
    );
    expect(actual).toStrictEqual(expected);
  });

  it("accepts every good fixture, including a well-formed used suppression", () => {
    expect(Object.fromEntries(lint("good"))).toStrictEqual({});
  });
});
