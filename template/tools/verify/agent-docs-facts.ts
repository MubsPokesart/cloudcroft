import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { assertBoundary, parseJson } from "@croft/core/schema";
import { z } from "zod";

import dunePlugin from "../oxlint/dune/index.ts";
import localPlugin from "../oxlint/local/index.ts";

/** An agent-facing markdown file, `path` relative to the repo root with `/` separators. */
export interface AgentDoc {
  readonly path: string;
  readonly text: string;
}

/** Everything the docs may cite, read from the real configs so docs cannot drift from them. */
export interface RepoFacts {
  readonly scope: string;
  /** Configured top-level lint rules: rule id to "enabled" (anything but `off`). */
  readonly lintRules: ReadonlyMap<string, boolean>;
  readonly customRules: readonly string[];
  readonly walls: ReadonlySet<string>;
  /** Workspace package name to its `exports` subpaths, or `null` when it has no `exports`. */
  readonly packageExports: ReadonlyMap<string, readonly string[] | null>;
  /** Workspace directory (`""` for the root) to its script names. */
  readonly scripts: ReadonlyMap<string, readonly string[]>;
  readonly cssVariables: ReadonlySet<string>;
  /** Directories `.gitignore` lists (`dist`, `.verify`, ...): build output that a clean checkout lacks. */
  readonly ignoredDirs: ReadonlySet<string>;
  /** Skills vendored by `bunx skills add` (keys of `skills-lock.json`); their docs are not ours to check. */
  readonly externalSkills: ReadonlySet<string>;
  readonly exists: (repoPath: string) => boolean;
}

const SKIPPED_DIRS = new Set([
  ".git",
  ".turbo",
  ".verify",
  "dist",
  "fixtures",
  "node_modules",
  "playwright-report",
  "test-results",
]);
const DOC_NAMES = new Set(["AGENTS.md", "CLAUDE.md", "DESIGN.md", "SKILL.md"]);
function isDocPath(relative: string): boolean {
  return DOC_NAMES.has(path.posix.basename(relative)) || relative.startsWith("docs/");
}

/** Reads every agent-facing doc: AGENTS/CLAUDE/DESIGN, skills and `docs/*.md`. */
export function readAgentDocs(root: string, relative = ""): AgentDoc[] {
  return readdirSync(path.join(root, relative), { withFileTypes: true }).flatMap((entry) => {
    const child = relative === "" ? entry.name : `${relative}/${entry.name}`;
    if (entry.isDirectory()) {
      return SKIPPED_DIRS.has(entry.name) ? [] : readAgentDocs(root, child);
    }
    return entry.name.endsWith(".md") && isDocPath(child)
      ? [{ path: child, text: readFileSync(path.join(root, child), "utf8") }]
      : [];
  });
}

const severitySchema = z
  .union([z.string(), z.tuple([z.string()], z.unknown()).transform(([level]) => level)])
  .transform((level) => level !== "off");
const oxlintConfigSchema = z.object({ rules: z.record(z.string(), severitySchema) });
const depcruiseConfigSchema = z.object({ forbidden: z.array(z.object({ name: z.string() })) });
const packageSchema = z.object({
  name: z.string(),
  workspaces: z.array(z.string()).optional(),
  exports: z.record(z.string(), z.string()).optional(),
  scripts: z.record(z.string(), z.string()).default({}),
});

function readJson<S extends z.ZodType>(file: string, schema: S): z.output<S> {
  const parsed = parseJson(file, schema, readFileSync(file, "utf8"));
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}

const skillsLockSchema = z.object({ skills: z.record(z.string(), z.unknown()) });

function readIgnoredDirs(root: string): Set<string> {
  const file = path.join(root, ".gitignore");
  if (!existsSync(file)) return new Set();
  return new Set(
    readFileSync(file, "utf8")
      .split(/\r?\n/u)
      .flatMap((line) => (/^[^#!*\s][^*\s]*\/$/u.test(line) ? [line.slice(0, -1)] : [])),
  );
}

function readExternalSkills(root: string): Set<string> {
  const file = path.join(root, "skills-lock.json");
  return existsSync(file)
    ? new Set(Object.keys(readJson(file, skillsLockSchema).skills))
    : new Set();
}

function workspaceDirs(root: string, patterns: readonly string[]): string[] {
  return patterns.flatMap((pattern) => {
    if (!pattern.endsWith("/*")) return [pattern];
    const parent = pattern.slice(0, -2);
    return readdirSync(path.join(root, parent), { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isDirectory() && existsSync(path.join(root, parent, entry.name, "package.json")),
      )
      .map((entry) => `${parent}/${entry.name}`);
  });
}

/** Loads the facts the docs are checked against from the repo at `root`. */
export function readRepoFacts(root: string): RepoFacts {
  const rootPackage = readJson(path.join(root, "package.json"), packageSchema);
  const workspaces = workspaceDirs(root, rootPackage.workspaces ?? []).map((dir) => ({
    dir,
    manifest: readJson(path.join(root, dir, "package.json"), packageSchema),
  }));
  const lint = readJson(path.join(root, ".oxlintrc.json"), oxlintConfigSchema);
  const depcruise = assertBoundary(
    ".dependency-cruiser.cjs",
    depcruiseConfigSchema,
    createRequire(import.meta.url)(path.join(root, ".dependency-cruiser.cjs")),
  );
  return {
    scope: `@${rootPackage.name}`,
    lintRules: new Map(Object.entries(lint.rules)),
    customRules: [
      ...Object.keys(dunePlugin.rules).map((rule) => `dune/${rule}`),
      ...Object.keys(localPlugin.rules).map((rule) => `local/${rule}`),
    ],
    walls: new Set(depcruise.forbidden.map((wall) => wall.name)),
    packageExports: new Map(
      workspaces.map(({ manifest }) => [
        manifest.name,
        manifest.exports === undefined ? null : Object.keys(manifest.exports),
      ]),
    ),
    scripts: new Map([
      ["", Object.keys(rootPackage.scripts)],
      ...workspaces.map(({ dir, manifest }) => [dir, Object.keys(manifest.scripts)] as const),
    ]),
    cssVariables: new Set(
      readFileSync(path.join(root, "packages/ui/src/tokens.css"), "utf8").match(
        /--[a-z][a-z0-9-]*/gu,
      ),
    ),
    ignoredDirs: readIgnoredDirs(root),
    externalSkills: readExternalSkills(root),
    exists: (repoPath) => existsSync(path.join(root, repoPath)),
  };
}
