# croft

Vite React SPA (`apps/web`), Hono API on Bun (`apps/api`), shared schemas (`packages/contracts`),
approved wrappers (`packages/core`), design system (`packages/ui`). Non-goals: SSR, auth.

You are the owner and long-term maintainer of this codebase, and its design is up to you. Keep changes scoped to the task; avoid drive-by refactors, renames, or cleanups.

## Commands (repo root)

| Task                                   | Command                                                       |
| -------------------------------------- | ------------------------------------------------------------- |
| Dev: web `:5173`, API `:8787`          | `bun run dev`                                                 |
| Format                                 | `bun run format`                                              |
| Lint, zero warnings                    | `bun run lint` (autofix: `bun run lint:fix`)                  |
| Folder walls                           | `bun run depcruise`                                           |
| Types                                  | `bun run typecheck`                                           |
| Unit, property, rule and doc tests     | `bun run test` (one workspace: `bun run --cwd apps/web test`) |
| Build, then Brotli budget 150/50/20 kB | `bun run build` then `bun run budget`                         |
| React health                           | `bun run doctor`                                              |
| Playwright smoke (prod build)          | `bun run e2e`                                                 |
| Live browser evidence                  | `bun run verify --url http://localhost:5173/`                 |
| All static gates                       | `bun run check`                                               |

Done means `bun run check` passes; UI changes also pass `bun run e2e` and the `verify-croft` skill.

## Rules and enforcers

Each error names its fix. Use the approved replacement instead of suppressing.

| Rule                       | Use                                                                                    | Enforcer                                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| No raw effects             | Query/Router loaders, derive in render, `@croft/core/react`                            | `dune/no-raw-effects`                                                                                       |
| No raw `fetch`             | `apiClient` + `useApiQuery` + `QueryView` (`apps/web/src/api`), `@croft/core/http`     | `dune/no-raw-fetch`                                                                                         |
| No raw interactive HTML    | `Button`, `Link` and form controls from `@croft/ui`                                    | `dune/no-raw-ui-elements`                                                                                   |
| No raw timers              | hooks in `@croft/core/react`, `sleep`/`after` in `@croft/core/timers`                  | `dune/no-raw-timers`                                                                                        |
| Env and logs in one place  | `apps/web/src/env.ts`, `apps/api/src/env.ts`, `createLogger` from `@croft/core/logger` | `dune/no-raw-env-and-console`                                                                               |
| Parse, never cast          | zod + `parseBoundary`/`parseJson` from `@croft/core/schema`; `as const` is fine        | `dune/no-as-casts`, `dune/no-unvalidated-json-parse`, `anti-slop/no-chained-type-assertions`                |
| Concrete boundary types    | named owner types; parse `unknown` once at the edge                                    | `anti-slop/no-unknown-returns`, `anti-slop/no-unsafe-dictionary-type`                                       |
| Comments say why           | JSDoc on exported package APIs; tracked `TODO(#123)`                                   | `dune/no-low-value-comments`                                                                                |
| Suppressions expire        | format below; never `@ts-ignore` or `@ts-nocheck`                                      | `dune/strict-suppression-format`                                                                            |
| Seams, not module mocks    | inject fakes (`docs/testing.md`)                                                       | `anti-slop/no-module-mocking`                                                                               |
| Tokens, not restyles       | `@croft/ui` variants; tokens in `packages/ui/src/tokens.css`                           | `shadcn/no-restyle`, `shadcn/no-raw-colors`, `shadcn/no-arbitrary-values`                                   |
| API paths via RPC          | `apiClient.api.*`                                                                      | `local/no-hardcoded-api-paths`                                                                              |
| Validate API input         | `zValidator` + `c.req.valid`                                                           | `local/no-unvalidated-api-input`                                                                            |
| No lost promises           | `await` it or handle its rejection                                                     | `typescript/no-floating-promises` (`bun run lint` and CI)                                                   |
| Packages never import apps | move shared code into `packages/*`                                                     | `depcruise/packages-no-app-imports`                                                                         |
| Packages stay layered      | contracts import only zod; core is UI-free; core and ui take app schemas as arguments  | `depcruise/core-no-ui-imports`, `depcruise/contracts-stay-plain`, `depcruise/packages-no-contracts-imports` |
| One API bridge             | type-only import in `apps/web/src/api/client.ts`                                       | `depcruise/web-api-wall`, `depcruise/web-api-type-only`                                                     |
| Features stay separate     | share via `apps/web/src/shared` or `packages/core`                                     | `depcruise/features-stay-separate`                                                                          |
| Prod never imports dev     | register in `apps/web/src/dev-registry.ts`                                             | `depcruise/no-prod-import-dev`                                                                              |
| No cycles                  | extract shared types (`apps/web/src/dev-types.ts`)                                     | `depcruise/no-circular`                                                                                     |
| Small bundles              | lazy routes, lean deps                                                                 | `tools/verify/bundle-budget.ts`                                                                             |

Suppression format (unused or expired ones fail the lint):
`// oxlint-disable-next-line <rule> -- reason: <why> | expires: YYYY-MM-DD | approved-by: @handle`

Built-in rules target bugs, not style. If one rejects correct code, propose turning it off in
`.oxlintrc.json` rather than contorting the code.

`react-perf/*` prop rules are off because the React Compiler memoizes.

## Where to look

- `DESIGN.md`: taste contract, tokens, motion. Read before any UI work.
- `docs/feature-map.md`: routes, states, test hooks. Update it with every route or state change.
- `docs/testing.md`: which test layer to write and how to build seams.
- Workspace rules: `apps/web/AGENTS.md`, `apps/api/AGENTS.md`, `packages/core/AGENTS.md`,
  `packages/contracts/AGENTS.md`, `packages/ui/AGENTS.md`.
- Rule sources: `tools/oxlint/dune`, `tools/oxlint/anti-slop`, `tools/oxlint/local`; walls in
  `.dependency-cruiser.cjs`.

## Skills

- `verify-croft`: drive the running app with agent-browser and report evidence.
- User-invoked only: `/design-grill`, `/ui-polish`, `/garden`, `/review-pr` (`.agents/skills/`).
- Vague about a look, or asked to be grilled? First follow `.agents/skills/design-grill/SKILL.md` step 1.
