/** An external skill pack and the skills the router skills (`/ui-polish`, `/garden`) route to. */
export interface SkillPack {
  readonly id: string;
  readonly source: string;
  readonly skills: readonly string[];
}

/** Pinned so a scaffold today and next month install the same way. */
export const SKILLS_CLI = "skills@1.9.0";

export const SKILL_PACKS: readonly SkillPack[] = [
  {
    id: "emil",
    source: "emilkowalski/skills",
    skills: ["emil-design-eng", "review-animations", "mobile-native", "break-ui"],
  },
  { id: "jakub", source: "jakubkrehel/skills", skills: ["better-interface", "state-machine"] },
  { id: "mwg", source: "GoogleChrome/modern-web-guidance", skills: ["modern-web-guidance"] },
  { id: "agent-browser", source: "vercel-labs/agent-browser", skills: ["agent-browser"] },
  {
    id: "pstack",
    source: "https://github.com/cursor/plugins/tree/main/pstack",
    skills: ["correct"],
  },
];

/**
 * `bun x skills add` arguments for one pack. Codex reads `.agents/skills` (next to the template's
 * own skills) and Claude Code reads `.claude/skills`; `--copy` keeps the repo free of symlinks so
 * it works on Windows. The CLI records each skill in `skills-lock.json`, which the doc-drift gate
 * uses to tell vendored skills from the app's own.
 */
export function skillInstallArgs(pack: SkillPack): string[] {
  return [
    "x",
    SKILLS_CLI,
    "add",
    pack.source,
    "--skill",
    ...pack.skills,
    "--agent",
    "codex",
    "claude-code",
    "--yes",
    "--copy",
  ];
}
