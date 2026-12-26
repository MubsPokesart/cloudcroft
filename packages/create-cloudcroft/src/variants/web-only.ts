import type { TextEdit, Variant } from "../variant.ts";

const VERIFY_SKILL = ".agents/skills/verify-croft/SKILL.md";
const HACKER_NEWS = "apps/web/src/features/stories/hacker-news.ts";

const AGENTS_EDITS: readonly TextEdit[] = [
  {
    file: "AGENTS.md",
    find: "Hono API on Bun (`apps/api`), shared schemas (`packages/contracts`),\napproved",
    replace: "no backend yet, shared schemas (`packages/contracts`),\napproved",
  },
  { file: "AGENTS.md", find: "Dev: web `:5173`, API `:8787`", replace: "Dev: web `:5173`" },
  {
    file: "AGENTS.md",
    find: "`apiClient` + `useApiQuery` + `QueryView` (`apps/web/src/api`), `@croft/core/http`",
    replace: "`useApiQuery` + `QueryView` (`apps/web/src/api`), `@croft/core/http`",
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
    find: "- `src/api/client.ts` is the only file that may `import type` from the API; read data with\n  `useApiQuery`",
    replace:
      "- Read APIs you do not control through `createOutsideSource`\n  (`src/features/stories/hacker-news.ts`); read data with `useApiQuery`",
  },
  {
    file: "packages/contracts/AGENTS.md",
    find: "Zod schemas that the API and the web app both check, so a form and its endpoint cannot disagree.",
    replace:
      "Zod schemas for what forms collect and the browser stores. An API you add later checks the same ones,\nso a form and its endpoint cannot disagree.",
  },
];

const DOC_EDITS: readonly TextEdit[] = [
  {
    file: "docs/feature-map.md",
    find: "`GET /api/stories?q=` succeeds",
    replace: "Hacker News answers",
  },
  {
    file: "docs/feature-map.md",
    find: "`GET /api/saved-stories` fails",
    replace: "storage is blocked or unreadable",
  },
  {
    file: "docs/feature-map.md",
    find: "`GET /api/saved-stories` succeeds",
    replace: "something saved",
  },
  {
    file: "docs/feature-map.md",
    find: "save or remove is rejected",
    replace: "the browser is out of storage",
  },
  {
    file: "docs/feature-map.md",
    find: /^API: `apps\/api\/src\/routes\/stories\.ts`[\s\S]*?`apps\/web\/src\/features\/stories\/api\.ts`\.\n/mu,
    replace:
      "Data: `apps/web/src/features/stories/api.ts` reads Hacker News from the browser and keeps saved stories\nin `localStorage`, one `saved-story:<id>` entry each, checked by the schemas in `packages/contracts/src/stories.ts`.\n",
  },
  {
    file: "docs/feature-map.md",
    find: /^\| `apps\/api\/src\/routes\/stories\.test\.ts` .*\n/mu,
    replace: "",
  },
  {
    file: "docs/feature-map.md",
    find: "`apps/api/src/stories/hacker-news.test.ts`",
    replace: "`apps/web/src/features/stories/hacker-news.test.ts`",
  },
  { file: "docs/testing.md", find: /^\| API route .*\n/mu, replace: "" },
  { file: "docs/testing.md", find: "User journey across web + API", replace: "User journey" },
  { file: "docs/testing.md", find: /^- API routes come from .*\n/mu, replace: "" },
  {
    file: "docs/testing.md",
    find: " on `:4173`,\nand starts the API on `:8788` against `apps/api/src/stories/hacker-news.stand-in.ts`, a local stand-in for\nHacker News. Import `test` from `apps/web/e2e/journey.ts`: it fails a journey on any console\nerror/warning or uncaught page error. Journeys share one running API, so each saves its own story.\n",
    replace:
      " on `:4173`.\nImport `test` from `apps/web/e2e/journey.ts`: it answers for Hacker News and fails a journey on any\nconsole error/warning or uncaught page error.\n",
  },
  {
    file: "docs/feature-map.md",
    find: /^\| `apps\/web\/src\/api\/client\.test\.ts` .*\n\| `apps\/web\/src\/api\/query\.test\.ts` .*\n/mu,
    replace: "",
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
  { file: "apps/web/vite.config.ts", find: /^const API_TARGET =[^;]*;\n/mu, replace: "" },
  {
    file: "apps/web/vite.config.ts",
    find: /^ {4}proxy: \{ "\/api": API_TARGET \},\n/gmu,
    replace: "",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: /^const HACKER_NEWS_URL = .*\nconst API_URL = .*\n/mu,
    replace: "",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: "      env: { API_TARGET: API_URL, VITE_API_URL: WEB_URL },\n",
    replace: "",
  },
  {
    file: "apps/web/src/api/query.ts",
    find: /^\/\*\* Asks again when the connection dropped[\s\S]*?^\}\n\n/mu,
    replace: "",
  },
  {
    file: "apps/web/src/api/query.ts",
    find: "        retry: shouldRetry,\n",
    replace: "        // `createOutsideSource` already retries.\n        retry: false,\n",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: " The API runs alongside via its `start` script.",
    replace: "",
  },
  {
    file: "apps/web/playwright.config.ts",
    find: /^ {4}\{\n {6}command: "bun \.\.\/api\/src\/stories\/hacker-news\.stand-in\.ts",[\s\S]*?^ {4}\},\n {4}\{\n {6}command: "bun run --cwd \.\.\/api start",[\s\S]*?^ {4}\},\n/mu,
    replace: "",
  },
  {
    file: "apps/web/e2e/journey.ts",
    find: 'import { expect, test as base } from "@playwright/test";\n',
    replace:
      'import { expect, test as base } from "@playwright/test";\nimport savedResponse from "../src/features/stories/hacker-news.fixture.json" with { type: "json" };\n',
  },
  {
    file: "apps/web/e2e/journey.ts",
    find: "/** Fails every journey on a console error, console warning or uncaught page error. */\nexport const test = base.extend<{ problems: string[] }>({\n",
    replace: `/**
 * Fails every journey on a console error, console warning or uncaught page error. Hacker News is
 * answered here, so journeys never touch the network: "outage" fails and "nothing" finds nothing.
 */
export const test = base.extend<{ problems: string[] }>({
  context: async ({ context }, runJourney) => {
    await context.route("https://hn.algolia.com/**", (route) => {
      const query = new URL(route.request().url()).searchParams.get("query");
      return route.fulfill({
        status: query === "outage" ? 503 : 200,
        json: query === "nothing" ? { hits: [] } : savedResponse,
      });
    });
    await runJourney(context);
  },
`,
  },
  {
    file: HACKER_NEWS,
    find: "/** Searches Hacker News stories. `baseUrl` lets the Playwright journeys use a local stand-in. */",
    replace: "/** Searches Hacker News stories. */",
  },
];

/** A single-page app without a backend: outside data and saved data both stay in the browser. */
export const WEB_ONLY: Variant = {
  flag: "--web-only",
  moves: ["hacker-news.ts", "hacker-news.test.ts", "hacker-news.fixture.json"].map((name) => ({
    from: `apps/api/src/stories/${name}`,
    to: `apps/web/src/features/stories/${name}`,
  })),
  removes: [
    "apps/api",
    "apps/web/src/api/client.ts",
    "apps/web/src/api/client.test.ts",
    "apps/web/src/api/query.test.ts",
  ],
  edits: [...AGENTS_EDITS, ...DOC_EDITS, ...CONFIG_EDITS],
  overlay: "web-only",
};
