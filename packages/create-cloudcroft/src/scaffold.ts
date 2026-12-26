import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { applyVariant } from "./variant.ts";
import { SQLITE } from "./variants/sqlite.ts";
import { WEB_ONLY } from "./variants/web-only.ts";

/** The placeholder app name used throughout `template/` (`@croft/web`, `verify-croft`, ...). */
export const TEMPLATE_NAME = "croft";
const TEMPLATE_TOKEN = new RegExp(String.raw`\b${TEMPLATE_NAME}\b`, "gu");
/** npm drops `.gitignore` from published tarballs, so the packed template ships it renamed. */
export const PACKED_GITIGNORE = "gitignore";
const PACKAGE_DIR = path.resolve(import.meta.dirname, "..");

/** SQLite belongs to the API, so a web-only app cannot have it. */
export type Stack = "full-stack" | "full-stack-sqlite" | "web-only";

export interface ScaffoldOptions {
  readonly appName: string;
  readonly targetDir: string;
  readonly stack: Stack;
}

/** Directory names and basename globs from a `.gitignore`; enough for the template's own file. */
export interface IgnoreRules {
  readonly dirs: ReadonlySet<string>;
  readonly files: readonly RegExp[];
}

/** The published package ships `template/` next to `src/`; in this repo it lives at the root. */
export function findTemplateDir(): string {
  const candidates = [
    path.join(PACKAGE_DIR, "template"),
    path.resolve(PACKAGE_DIR, "../../template"),
  ];
  const found = candidates.find((dir) => existsSync(path.join(dir, "package.json")));
  if (found === undefined) {
    throw new Error(`Cannot find the template; looked in ${candidates.join(" and ")}.`);
  }
  return found;
}

function globToRegExp(glob: string): RegExp {
  const escaped = glob
    .split("*")
    .map((part) => part.replaceAll(/[.+?^${}()|[\]\\]/gu, String.raw`\$&`));
  return new RegExp(`^${escaped.join("[^/]*")}$`, "u");
}

export function parseIgnoreRules(text: string): IgnoreRules {
  const patterns = text
    .split(/\r?\n/u)
    .map((line) => line.trim().replace(/^\//u, ""))
    .filter((line) => line !== "" && !line.startsWith("#") && !line.startsWith("!"));
  return {
    dirs: new Set([
      ".git",
      ...patterns.flatMap((line) => (line.endsWith("/") ? [line.slice(0, -1)] : [])),
    ]),
    files: patterns.flatMap((line) => (line.endsWith("/") ? [] : [globToRegExp(line)])),
  };
}

export function readIgnoreRules(templateDir: string): IgnoreRules {
  const file = [".gitignore", PACKED_GITIGNORE]
    .map((name) => path.join(templateDir, name))
    .find((candidate) => existsSync(candidate));
  return parseIgnoreRules(file === undefined ? "" : readFileSync(file, "utf8"));
}

/** Copies `from` into `to`, skipping everything the template's `.gitignore` excludes. */
export function copyTree(from: string, to: string, rules: IgnoreRules): void {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    if (entry.isDirectory()) {
      if (!rules.dirs.has(entry.name)) copyTree(source, path.join(to, entry.name), rules);
    } else if (!rules.files.some((pattern) => pattern.test(entry.name))) {
      copyFileSync(source, path.join(to, entry.name));
    }
  }
}

function rewriteFile(file: string, appName: string): void {
  const bytes = readFileSync(file);
  if (bytes.includes(0)) return;
  const text = bytes.toString("utf8");
  const renamed = text.replaceAll(TEMPLATE_TOKEN, appName);
  if (renamed !== text) writeFileSync(file, renamed);
}

/** Replaces the template name in every file's contents and in file and directory names. */
export function substituteName(dir: string, appName: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const current = path.join(dir, entry.name);
    if (entry.isDirectory()) substituteName(current, appName);
    else rewriteFile(current, appName);
    const renamed = entry.name.replaceAll(TEMPLATE_TOKEN, appName);
    if (renamed !== entry.name) renameSync(current, path.join(dir, renamed));
  }
}

/** Stamps a new app from the template: copy, the chosen stack's changes, then renaming. */
export function scaffold(options: ScaffoldOptions, templateDir = findTemplateDir()): void {
  const { appName, targetDir, stack } = options;
  if (existsSync(targetDir) && readdirSync(targetDir).length > 0) {
    throw new Error(`${targetDir} already exists and is not empty. Pick a new app name.`);
  }
  copyTree(templateDir, targetDir, readIgnoreRules(templateDir));
  const packedGitignore = path.join(targetDir, PACKED_GITIGNORE);
  if (existsSync(packedGitignore)) renameSync(packedGitignore, path.join(targetDir, ".gitignore"));
  if (stack === "web-only") applyVariant(targetDir, WEB_ONLY);
  if (stack === "full-stack-sqlite") applyVariant(targetDir, SQLITE);
  substituteName(targetDir, appName);
}
