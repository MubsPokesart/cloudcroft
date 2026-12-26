import { cpSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** One required change to a template file; `find` must match or the scaffold fails loudly. */
interface TextEdit {
  readonly file: string;
  readonly find: string | RegExp;
  readonly replace: string;
}

const OVERLAY_DIR = path.resolve(import.meta.dirname, "../overlays/web-only");
const REMOVED_PATHS = ["apps/api", "apps/web/src/api/client.ts"];
const VERIFY_SKILL = ".agents/skills/verify-croft/SKILL.md";

const AGENTS_EDITS: readonly TextEdit[] = [
  {
    file: "AGENTS.md",
    find: "Vite SPA (`apps/web`), Hono API on Bun (`apps/api`), approved\nwrappers (`packages/core`), design system (`packages/ui`).",
    replace:
      "Vite SPA (`apps/web`, no backend yet), approved\nwrappers (`packages/core`), design system (`packages/ui`).",
  },
  { file: "AGENTS.md", find: "Dev: web `:5173`, API `:8787`", replace: "Dev: web `:5173`" },
  {
    file: "AGENTS.md",
    find: "`apiClient` + `useApiQuery` (`apps/web/src/api`), `@croft/core/http`",
    replace: "`useApiQuery` (`apps/web/src/api`) + `requestJson` from `@croft/core/http`",
  },
  {
    file: "AGENTS.md",
    find: "`apps/web/src/env.ts`, `apps/api/src/env.ts`, `createLogger`",
    replace: "`apps/web/src/env.ts`, `createLogger`",
  },
  {
    file: "AGENTS.md",
    find: /^\| API paths via RPC +\| `apiClient\.api\.\*` +\|/mu,
    replace: "| API paths in one place | one typed client module in `apps/web/src/api/` |",
  },
  { file: "AGENTS.md", find: /^\| One API bridge .*\n/mu, replace: "" },
  {
    file: "AGENTS.md",
    find: "| Validate API input ",
    replace: "| Validate input if you add a Hono API ",
  },
  {
    file: "AGENTS.md",
    find: "`apps/web/AGENTS.md`, `apps/api/AGENTS.md`, ",
    replace: "`apps/web/AGENTS.md`, ",
  },
  {
    file: "apps/web/AGENTS.md",
    find: /^- `src\/api\/client\.ts` is the only file[\s\S]*?`src\/api\/query\.ts`\.\n/mu,
    replace:
      "- `src/api/`: data flows through `useApiQuery` in `src/api/query.ts`; put a typed client here\n  (built on `requestJson` from `@croft/core/http`) when a backend appears.\n",
  },
];

const DOC_EDITS: readonly TextEdit[] = [
  {
    file: "docs/feature-map.md",
    find: "`GET /api/greetings?name=` succeeds",
    replace: "lookup resolves",
  },
  {
    file: "docs/feature-map.md",
    find: "submit → `POST /api/greetings` 201",
    replace: "submit resolves",
  },
  { file: "docs/feature-map.md", find: "| POST rejects ", replace: "| save rejects " },
  {
    file: "docs/feature-map.md",
    find: /^API contract: [\s\S]*?`apps\/web\/src\/features\/greeting\/api\.ts`\.\n/mu,
    replace:
      "Data source: `apps/web/src/features/greeting/api.ts` computes greetings in the browser; swap in a\ntyped client from `apps/web/src/api/` when a backend exists.\n",
  },
  {
    file: "docs/feature-map.md",
    find: /^\| `apps\/api\/src\/routes\/greetings\.test\.ts` .*\n/mu,
    replace: "",
  },
  { file: "docs/testing.md", find: /^\| API route .*\n/mu, replace: "" },
  { file: "docs/testing.md", find: "User journey across web + API", replace: "User journey" },
  { file: "docs/testing.md", find: /^- API routes are exported Hono apps.*\n/mu, replace: "" },
  {
    file: "docs/testing.md",
    find: " on `:4173`,\nand starts the API on `:8787`. Every journey",
    replace: " on `:4173`.\nEvery journey",
  },
  {
    file: "docs/testing.md",
    find: "already-running servers on those ports are reused",
    replace: "an already-running server on that port is reused",
  },
  {
    file: VERIFY_SKILL,
    find: "(web on `http://localhost:5173`, API on `http://localhost:8787`).",
    replace: "(web on `http://localhost:5173`).",
  },
  {
    file: VERIFY_SKILL,
    find: 'responds and `http://localhost:8787/api/health` returns\n  `{"status":"ok"}`. If a port',
    replace: "responds. If the port",
  },
  {
    file: VERIFY_SKILL,
    find: "child `vite` and `bun` processes on\n  ports 5173 and 8787)",
    replace: "child `vite` process on\n  port 5173)",
  },
  {
    file: ".agents/skills/review-pr/SKILL.md",
    find: ", contract drift between\n   `apps/api` and `apps/web`,",
    replace: ",",
  },
];

const CONFIG_EDITS: readonly TextEdit[] = [
  { file: "apps/web/package.json", find: /^ {4}"hono": "[^"]+",\n/mu, replace: "" },
  { file: "apps/web/package.json", find: /^ {4}"@croft\/api": "workspace:\*",\n/mu, replace: "" },
  { file: "apps/web/vite.config.ts", find: /^const API_TARGET = .*\n/mu, replace: "" },
  {
    file: "apps/web/vite.config.ts",
    find: /^ {4}proxy: \{ "\/api": API_TARGET \},\n/gmu,
    replace: "",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: " The API runs alongside via its `start` script.",
    replace: "",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: /^ {4}\{\n {6}command: "bun run --cwd \.\.\/api start",[\s\S]*?^ {4}\},\n/mu,
    replace: "",
  },
];

/** Every edit that turns the full-stack template into a web-only app, anchored on template text. */
export const WEB_ONLY_EDITS: readonly TextEdit[] = [...AGENTS_EDITS, ...DOC_EDITS, ...CONFIG_EDITS];

function matches(text: string, find: string | RegExp): boolean {
  return find instanceof RegExp ? text.search(find) !== -1 : text.includes(find);
}

function applyEdit(root: string, edit: TextEdit): void {
  const file = path.join(root, edit.file);
  const text = readFileSync(file, "utf8");
  if (!matches(text, edit.find)) {
    throw new Error(
      `--web-only: ${edit.file} no longer contains ${String(edit.find)}. Update packages/create-cloudcroft/src/web-only.ts to match the template.`,
    );
  }
  writeFileSync(file, text.replace(edit.find, edit.replace));
}

/** Prunes `apps/api` and the Hono bridge from a freshly copied template and rewrites the docs. */
export function applyWebOnly(root: string): void {
  for (const removed of REMOVED_PATHS) {
    if (!existsSync(path.join(root, removed))) {
      throw new Error(`--web-only: template has no ${removed} to remove.`);
    }
    rmSync(path.join(root, removed), { recursive: true });
  }
  for (const edit of WEB_ONLY_EDITS) applyEdit(root, edit);
  cpSync(OVERLAY_DIR, root, { recursive: true });
}
