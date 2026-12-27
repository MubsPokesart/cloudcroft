import type { TextEdit, Variant } from "../variant.ts";

const CODE_EDITS: readonly TextEdit[] = [
  {
    file: "apps/api/src/env.ts",
    find: "  LOG_LEVEL:",
    replace: '  DATABASE_PATH: z.string().min(1).default("data/app.db"),\n  LOG_LEVEL:',
  },
  {
    file: "apps/api/src/server.ts",
    find: 'import { env } from "./env.ts";\n',
    replace: 'import { openDatabase } from "./db/database.ts";\nimport { env } from "./env.ts";\n',
  },
  {
    file: "apps/api/src/server.ts",
    find: "createSavedStories()",
    replace: "createSavedStories(openDatabase(env.DATABASE_PATH))",
  },
  {
    file: "apps/api/src/routes/stories.test.ts",
    find: 'import { createRoutes } from "../index.ts";\n',
    replace:
      'import { openDatabase } from "../db/database.ts";\nimport { createRoutes } from "../index.ts";\n',
  },
  {
    file: "apps/api/src/routes/stories.test.ts",
    find: "  return createRoutes({ searchStories, savedStories: createSavedStories() });",
    replace:
      '  const savedStories = createSavedStories(openDatabase(":memory:"));\n  return createRoutes({ searchStories, savedStories });',
  },
  {
    file: "apps/web/playwright.config.ts",
    find: "HN_API_URL: HACKER_NEWS_URL }",
    replace: 'HN_API_URL: HACKER_NEWS_URL, DATABASE_PATH: ":memory:" }',
  },
  { file: ".gitignore", find: "node_modules/\n", replace: "node_modules/\n/apps/api/data/\n" },
];

const DOC_EDITS: readonly TextEdit[] = [
  {
    file: "AGENTS.md",
    find: "Hono API on Bun (`apps/api`), shared schemas (`packages/contracts`),\napproved wrappers",
    replace:
      "Hono API on Bun with SQLite (`apps/api`), shared schemas\n(`packages/contracts`), approved wrappers",
  },
  {
    file: "apps/api/AGENTS.md",
    find: "- Mount routes in",
    replace: `- SQLite: \`openDatabase\` in \`src/db/database.ts\` (\`DATABASE_PATH\` in \`src/env.ts\` says where).
  Change tables by adding to the end of \`src/db/migrations.ts\`; the API applies new entries on start.
- Check every row with \`assertBoundary\` and a schema (\`src/stories/saved-stories.ts\`). Tightening a
  schema needs a migration that fixes the old rows.
- Mount routes in`,
  },
  {
    file: "docs/feature-map.md",
    find: /Saved stories live in memory\n\(`apps\/api\/src\/stories\/saved-stories\.ts`\): every visitor shares one list and a restart clears it\./u,
    replace:
      "Saved stories live in SQLite\n(`apps/api/src/stories/saved-stories.ts`): every visitor shares one list.",
  },
  {
    file: "docs/feature-map.md",
    find: "| `bun run verify --url <url>` ",
    replace:
      "| `apps/api/src/stories/saved-stories.test.ts` | saving to a real database file, reopening it, rejecting a bad row |\n| `bun run verify --url <url>` ",
  },
  {
    file: "docs/testing.md",
    find: "- Timers: drive",
    replace:
      '- Database: open a real file in a temporary folder (`apps/api/src/db/database.test.ts`), or\n  `openDatabase(":memory:")` when the file itself does not matter. These tests need\n  Node 22.16 or newer.\n- Timers: drive',
  },
  {
    file: "docs/testing.md",
    find: "Journeys share one running API,",
    replace: "Journeys share one running API with an in-memory database,",
  },
];

/** Keeps the API's data in SQLite through `node:sqlite`, which Bun and Node both ship. */
export const SQLITE: Variant = {
  flag: "--sqlite",
  moves: [],
  removes: [],
  edits: [...CODE_EDITS, ...DOC_EDITS],
  overlay: "sqlite",
};
