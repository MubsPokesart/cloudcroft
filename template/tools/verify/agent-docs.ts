import path from "node:path";

import { z } from "zod";

import type { AgentDoc, RepoFacts } from "./agent-docs-facts.ts";

export const ROOT_AGENTS_MAX_LINES = 80;
export const NESTED_AGENTS_MAX_LINES = 25;
export const ROUTER_SKILLS = ["design-grill", "garden", "review-pr", "ui-polish"] as const;
const CLAUDE_CONTENT = "@AGENTS.md\n";
/** Plugin rules must be configured explicitly; built-in rules may come from enabled categories. */
const CUSTOM_RULE = /^(?:anti-slop|dune|local|shadcn)\/[a-z0-9-]+$/u;
const LINT_RULE =
  /^(?:anti-slop|dune|local|shadcn|eslint|typescript|unicorn|oxc|import|react|react-perf|jsx-a11y|vitest)\/[a-z0-9-]+$/u;
const WALL = /^depcruise\/([a-z0-9-]+)$/u;
const SPECIFIER = /^(@[\w-]+\/[\w.-]+)(\/[\w./-]+)?$/u;
const CSS_VARIABLE = /^--[a-z][a-z0-9-]*$/u;
const NOT_A_PATH = /[\s*<>{}$:()"'=]/u;
const BUN_RUN = /^bun run (?:--cwd (\S+) )?([\w:-]+)/u;
const BACKTICKED = /`([^`\n]+)`/gu;
const EXTERNAL_SKILL = /^\.(?:agents|claude)\/skills\/([^/]+)\//u;

function backticked(text: string): string[] {
  return [...text.matchAll(BACKTICKED)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );
}

function docDir(doc: AgentDoc): string {
  const dir = path.posix.dirname(doc.path);
  return dir === "." ? "" : dir;
}

function checkLintRule(token: string, facts: RepoFacts): string | null {
  return facts.lintRules.has(token)
    ? null
    : `cites \`${token}\`, which .oxlintrc.json does not configure`;
}

function checkWall(wall: string, facts: RepoFacts): string | null {
  return facts.walls.has(wall)
    ? null
    : `cites \`depcruise/${wall}\`, which .dependency-cruiser.cjs does not define`;
}

function checkSpecifier(
  name: string,
  subpath: string | undefined,
  facts: RepoFacts,
): string | null {
  if (!name.startsWith(`${facts.scope}/`)) return null;
  const exported = facts.packageExports.get(name);
  if (exported === undefined) return `cites \`${name}\`, which is not a workspace package`;
  const entry = subpath === undefined ? "." : `.${subpath}`;
  return exported === null || exported.includes(entry)
    ? null
    : `cites \`${name}${subpath ?? ""}\`, which ${name} does not export`;
}

function checkPath(token: string, doc: AgentDoc, facts: RepoFacts): string | null {
  const local = path.posix.normalize(path.posix.join(docDir(doc), token));
  const candidates = local.startsWith("..") ? [token] : [local, token];
  const isBuildOutput = candidates.some((candidate) =>
    candidate.split("/").some((segment) => facts.ignoredDirs.has(segment)),
  );
  return isBuildOutput ||
    candidates.some((candidate) => facts.exists(candidate.replace(/\/$/u, "")))
    ? null
    : `cites \`${token}\`, which does not exist`;
}

function scriptDir(doc: AgentDoc, cwd: string | undefined, facts: RepoFacts): string {
  const base = facts.scripts.has(docDir(doc)) ? docDir(doc) : "";
  const dir = cwd === undefined ? base : path.posix.normalize(path.posix.join(base, cwd));
  return dir === "." ? "" : dir;
}

function checkCommand(
  cwd: string | undefined,
  script: string,
  doc: AgentDoc,
  facts: RepoFacts,
): string | null {
  const dir = scriptDir(doc, cwd, facts);
  return facts.scripts.get(dir)?.includes(script) === true
    ? null
    : `runs \`bun run ${script}\`, which ${dir === "" ? "the root" : dir} package.json does not define`;
}

function checkCssVariable(token: string, doc: AgentDoc, facts: RepoFacts): string | null {
  const isStyleDoc = doc.path === "DESIGN.md" || doc.path.endsWith("AGENTS.md");
  return !isStyleDoc || facts.cssVariables.has(token)
    ? null
    : `cites \`${token}\`, which packages/ui/src/tokens.css does not mention`;
}

function isPathToken(token: string): boolean {
  return (
    token.includes("/") &&
    !NOT_A_PATH.test(token) &&
    !/^[/@-]/u.test(token) &&
    !token.includes("://")
  );
}

function checkToken(token: string, doc: AgentDoc, facts: RepoFacts): string | null {
  const wall = WALL.exec(token);
  const specifier = SPECIFIER.exec(token);
  const command = BUN_RUN.exec(token);
  if (wall?.[1] !== undefined) return checkWall(wall[1], facts);
  if (CUSTOM_RULE.test(token)) return checkLintRule(token, facts);
  if (LINT_RULE.test(token)) return null;
  if (specifier?.[1] !== undefined) return checkSpecifier(specifier[1], specifier[2], facts);
  if (command?.[2] !== undefined) return checkCommand(command[1], command[2], doc, facts);
  if (CSS_VARIABLE.test(token)) return checkCssVariable(token, doc, facts);
  return isPathToken(token) ? checkPath(token, doc, facts) : null;
}

function checkEnforcers(doc: AgentDoc, facts: RepoFacts): string[] {
  const enforcerCells = doc.text
    .split("\n")
    .filter((line) => line.startsWith("|"))
    .map((line) => line.split("|").at(-2) ?? "");
  return backticked(enforcerCells.join("\n")).flatMap((token) =>
    LINT_RULE.test(token) && facts.lintRules.get(token) === false
      ? [`lists \`${token}\` as an enforcer, but it is off in .oxlintrc.json`]
      : [],
  );
}

function checkLineCap(doc: AgentDoc): string[] {
  if (path.posix.basename(doc.path) !== "AGENTS.md") return [];
  const max = doc.path === "AGENTS.md" ? ROOT_AGENTS_MAX_LINES : NESTED_AGENTS_MAX_LINES;
  const lines = doc.text.trimEnd().split("\n").length;
  return lines < max ? [] : [`has ${lines} lines; keep it under ${max}`];
}

const frontmatterSchema = z.object({
  name: z.string(),
  description: z.string().min(1),
  "disable-model-invocation": z.literal("true").optional(),
});

function checkSkill(doc: AgentDoc): string[] {
  const match = /^\.agents\/skills\/([^/]+)\/SKILL\.md$/u.exec(doc.path);
  if (match?.[1] === undefined) return [];
  const dir = match[1];
  const block = /^---\n([\s\S]*?)\n---\n/u.exec(doc.text)?.[1] ?? "";
  const fields = Object.fromEntries(
    block
      .split("\n")
      .map((line) => [
        line.slice(0, line.indexOf(":")).trim(),
        line.slice(line.indexOf(":") + 1).trim(),
      ]),
  );
  const parsed = frontmatterSchema.safeParse(fields);
  if (!parsed.success) return ["needs frontmatter with `name` and `description`"];
  const isRouter = ROUTER_SKILLS.some((router) => router === dir);
  const isUserInvoked = parsed.data["disable-model-invocation"] !== undefined;
  return [
    ...(parsed.data.name === dir
      ? []
      : [`frontmatter name \`${parsed.data.name}\` must be \`${dir}\``]),
    ...(isRouter === isUserInvoked
      ? []
      : [
          `${isRouter ? "router skills need" : "model-invoked skills must not set"} \`disable-model-invocation: true\``,
        ]),
  ];
}

function checkCoverage(docs: readonly AgentDoc[], facts: RepoFacts): string[] {
  const root = docs.find((doc) => doc.path === "AGENTS.md");
  const claude = docs.find((doc) => doc.path === "CLAUDE.md");
  if (root === undefined) return ["AGENTS.md: missing"];
  const cited = new Set(backticked(root.text).map((token) => token.replace(/^\//u, "")));
  const skills = docs.flatMap((doc) => /^\.agents\/skills\/([^/]+)\//u.exec(doc.path)?.[1] ?? []);
  return [
    ...(claude?.text === CLAUDE_CONTENT
      ? []
      : [`CLAUDE.md: must contain exactly ${JSON.stringify(CLAUDE_CONTENT)}`]),
    ...facts.customRules.flatMap((rule) =>
      cited.has(rule) ? [] : [`AGENTS.md: does not cite \`${rule}\``],
    ),
    ...skills.flatMap((skill) =>
      cited.has(skill) ? [] : [`AGENTS.md: does not list skill \`${skill}\``],
    ),
  ];
}

/** Every way the agent docs disagree with the repo, as `<doc>: <problem>` lines. Empty means in sync. */
export function findDrift(allDocs: readonly AgentDoc[], facts: RepoFacts): string[] {
  const docs = allDocs.filter(
    (doc) => !facts.externalSkills.has(EXTERNAL_SKILL.exec(doc.path)?.[1] ?? ""),
  );
  const perDoc = docs.flatMap((doc) =>
    [
      ...backticked(doc.text).flatMap((token) => checkToken(token, doc, facts) ?? []),
      ...checkEnforcers(doc, facts),
      ...checkLineCap(doc),
      ...checkSkill(doc),
    ].map((problem) => `${doc.path}: ${problem}`),
  );
  return [...new Set([...perDoc, ...checkCoverage(docs, facts)])].toSorted();
}
