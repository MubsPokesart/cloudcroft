import path from "node:path";

import { describe, expect, it } from "vitest";

import { type AgentDoc, readAgentDocs, readRepoFacts } from "./agent-docs-facts.ts";
import { findDrift } from "./agent-docs.ts";

const TEMPLATE_ROOT = path.resolve(import.meta.dirname, "../..");
const facts = readRepoFacts(TEMPLATE_ROOT);
const docs = readAgentDocs(TEMPLATE_ROOT);

const BROKEN_ROOT_LINES = [
  "| Bad rule | nothing | `dune/no-such-rule`, `anti-slop/require-readable-spacing` |",
  "Walls: `depcruise/no-such-wall`. Wrappers: `@croft/core/nope`, `@croft/nope`.",
  "Files: `apps/web/src/missing.ts`. Run `bun run nope` or `bun run --cwd packages/core e2e`.",
];

const VENDORED: AgentDoc = {
  path: ".agents/skills/vendored/SKILL.md",
  text: "---\nname: other\ndescription: x\ndisable-model-invocation: true\n---\n`src/gone.ts`\n",
};
const OUTPUTS: AgentDoc = {
  path: "docs/outputs.md",
  text: "`.verify/shot.png` `dist/` `src/gone/`\n",
};

function breakDoc(doc: AgentDoc): AgentDoc {
  const broken = new Map([
    [
      "AGENTS.md",
      `${doc.text.replace("`local/no-hardcoded-api-paths`", "local rules")}${BROKEN_ROOT_LINES.join("\n")}\n`,
    ],
    ["CLAUDE.md", "See AGENTS.md\n"],
    ["DESIGN.md", `${doc.text}\nUse \`--no-such-token\`.\n`],
    ["packages/core/AGENTS.md", `${doc.text}${"filler\n".repeat(20)}`],
    [".agents/skills/garden/SKILL.md", doc.text.replace("disable-model-invocation: true\n", "")],
    [".agents/skills/review-pr/SKILL.md", doc.text.replace("name: review-pr", "name: review")],
  ]);
  return { path: doc.path, text: broken.get(doc.path) ?? doc.text };
}

describe("agent docs", () => {
  it("finds the docs it guards", () => {
    expect(docs.map((doc) => doc.path)).toStrictEqual(
      expect.arrayContaining([
        "AGENTS.md",
        "CLAUDE.md",
        "DESIGN.md",
        "apps/web/AGENTS.md",
        "docs/testing.md",
        ".agents/skills/review-pr/SKILL.md",
      ]),
    );
  });

  it("match the repo: rules, walls, paths, exports, scripts, tokens, skills and caps", () => {
    expect(findDrift(docs, facts)).toStrictEqual([]);
  });

  it("report every kind of drift", () => {
    expect(
      findDrift(
        docs.map((doc) => breakDoc(doc)),
        facts,
      ),
    ).toStrictEqual([
      ".agents/skills/garden/SKILL.md: router skills need `disable-model-invocation: true`",
      ".agents/skills/review-pr/SKILL.md: frontmatter name `review` must be `review-pr`",
      "AGENTS.md: cites `@croft/core/nope`, which @croft/core does not export",
      "AGENTS.md: cites `@croft/nope`, which is not a workspace package",
      "AGENTS.md: cites `apps/web/src/missing.ts`, which does not exist",
      "AGENTS.md: cites `depcruise/no-such-wall`, which .dependency-cruiser.cjs does not define",
      "AGENTS.md: cites `dune/no-such-rule`, which .oxlintrc.json does not configure",
      "AGENTS.md: does not cite `local/no-hardcoded-api-paths`",
      "AGENTS.md: lists `anti-slop/require-readable-spacing` as an enforcer, but it is off in .oxlintrc.json",
      "AGENTS.md: runs `bun run e2e`, which packages/core package.json does not define",
      "AGENTS.md: runs `bun run nope`, which the root package.json does not define",
      'CLAUDE.md: must contain exactly "@AGENTS.md\\n"',
      "DESIGN.md: cites `--no-such-token`, which packages/ui/src/tokens.css does not mention",
      "packages/core/AGENTS.md: has 37 lines; keep it under 25",
    ]);
  });
});

describe("agent docs exemptions", () => {
  it("skip vendored skills and gitignored build output, but not missing source paths", () => {
    const withVendored = {
      ...facts,
      externalSkills: new Set([...facts.externalSkills, "vendored"]),
    };
    expect(
      findDrift(
        [...docs, VENDORED, { ...VENDORED, path: ".claude/skills/vendored/SKILL.md" }],
        withVendored,
      ),
    ).toStrictEqual([]);
    expect(
      findDrift([OUTPUTS], { ...withVendored, exists: () => false }).filter((problem) =>
        problem.startsWith("docs/"),
      ),
    ).toStrictEqual(["docs/outputs.md: cites `src/gone/`, which does not exist"]);
  });
});
