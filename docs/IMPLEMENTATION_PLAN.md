# `cloudcroft` (`create-cloudcroft`) — Architecture & Implementation Plan

An agentic TypeScript + React web-app scaffolder inspired by Lauren Tan's **Dune**, engineered so low-context agents write remarkable UI/UX and clean, fast code by default — while keeping shipping friction near zero.

---

## 1. Locked Design Decisions

| Branch                                     | Locked Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Audience & Form Factor**              | Greenfield-only v1, personal-first with OSS-ready architecture. CLI scaffolder (`create-cloudcroft`) wrapping a live, CI-tested `template/` monorepo. Vendored frontier lint rules in `tools/oxlint/` so agents can inspect rule source and add app-local rules.                                                                                                                                                                                                                                                                                                                                                                                                      |
| **2. Stack & Runtime**                     | Monorepo (`apps/web` Vite + React 19 w/ React Compiler + TanStack Router & Query, `apps/api` Hono, `packages/contracts`, `packages/core`, `packages/ui`) + `--web-only` CLI flag for pure SPAs + opt-in `--sqlite` for the API's data (off by default, `node:sqlite`, no ORM; rejected with `--web-only` because it belongs to the API). **Bun (`linker = "isolated"` in `bunfig.toml`) + Turborepo + Vitest + `tsc`**.                                                                                                                                                                                                                                               |
| **3. Layer 1 (Wrappers & Walls)**          | **Core 5 wrapper+ban pairs** (effects, `fetch`, raw HTML interactive elements, timers, `env`/`console`) exempt only in `packages/core` & `packages/ui`. Full package + feature isolation walls, zero cycles, prod-cannot-import-`dev`, and **single-bridge `import type { AppType }`** in `apps/web/src/api/client.ts` for Hono RPC.                                                                                                                                                                                                                                                                                                                                  |
| **4. Layer 2 (Static Analysis & Budgets)** | **Pure `oxlint`** (bug-focused rules, type-aware in `bun run lint`/CI + `--deny-warnings` + `reportUnusedDisableDirectives: "error"`) + `oxfmt` + vendored `jsPlugins` (`anti-slop`, `dune` / `t3code`-style rules, `@shadcn/lint`, `local/`) + `dependency-cruiser` (`tsPreCompilationDeps: true`) + pinned `react-doctor` (`--no-telemetry`). **Strict Dune Governance (closes Gap #6):** ban `as` casts (except `as const`), strict `no-low-value-comments`, expiring + human-approved suppressions (`reason` + `expires: YYYY-MM-DD` + `approved-by: @handle`). Blocking Brotli budgets (`<=150 kB` cold JS, `<=50 kB` route JS, `<=20 kB` CSS).                  |
| **Self-Enforcement (Dogfooding)**          | `cloudcroft` itself enforces its own non-React guardrail subset (`oxlint` bug-focused rules + `anti-slop` + `dune/no-as-casts` + `dune/no-low-value-comments` + `dune/strict-suppression-format` + `dune/no-unvalidated-json-parse` + `oxfmt` + strict `tsconfig` + `<3s` `lefthook` + root `AGENTS.md` / `CLAUDE.md`) on `packages/create-cloudcroft/**` and root scripts — avoiding `anti-slop`'s mistake of not running its own rules.                                                                                                                                                                                                                             |
| **Anti-Friction Tiering Law**              | **Pre-commit (`lefthook`, `<3s`, staged-only, zero LLM):** `oxfmt` + `oxlint` + `react-doctor --staged`. **Task-done (scoped):** targeted `vitest` + `tsc` + `depcruise`. **CI (`<60s` parallel):** full checks + build + Brotli budget + Playwright. **On-demand only:** UI/review/gardening skills (never auto-looped).                                                                                                                                                                                                                                                                                                                                             |
| **5. UI/UX & `/design-grill`**             | Base UI + shadcn/ui (~12 starter primitives) + Tailwind CSS v4 + two-layer semantic tokens (`tokens.css`) + **Emil Kowalski's craft defaults baked into Layer 1** (`cubic-bezier(0.23, 1, 0.32, 1)`, `<300ms` size-matched durations, `scale(0.95)` popovers w/ trigger `transform-origin`, `scale(0.97)` active press, `0ms` adjacent tooltip delay, GPU-only `transform`/`opacity`, `@media (hover: hover) and (pointer: fine)`, `prefers-reduced-motion` opacity fallback, single `<Toaster />`, `0ms` keyboard-action snap). Dev-only `/showcase` & `/prototypes/$slug` (sandboxed from token lint; unreachable from prod). First-class `/design-grill` workflow. |
| **6. Layer 3 (Verification)**              | `agent-browser` + generated `verify-<app>` skill (Launch/Doctor/Drive/Evidence/Cleanup) + `docs/feature-map.md` + reusable `tools/verify/driver.ts` + **Playwright** (native Windows + CI) + **Vitest / RTL** (`vi.mock` banned) + **`fast-check`** property tests.                                                                                                                                                                                                                                                                                                                                                                                                   |
| **7. Layer 4 (Agent Wiring)**              | Progressive disclosure (`mattpocock/skills` `writing-for-agents` + `SKILL-MECHANICS.md`): short root `AGENTS.md` (<80 lines, bounded ownership clause, rule->enforcer table, crisp context pointers) + tiny nested `AGENTS.md` per workspace + `CLAUDE.md` (`@AGENTS.md`, no Windows symlinks) + `.agents/skills/` with **4 user-invoked routers (`disable-model-invocation: true`)**: `/design-grill`, `/ui-polish`, `/garden`, `/review-pr` + doc-drift CI test (`tools/verify/agent-docs.test.ts`) + `tools/oxlint/local/` gardening harness.                                                                                                                      |
| **8. MVP & Proof**                         | Automated positive/negative fixture tests for every rule & wall, full Windows CLI smoke test (`full` + `--web-only`), and a **Thorsten Ball control-vs-treatment bake-off** building a real app from `Random Project Ideas.txt`.                                                                                                                                                                                                                                                                                                                                                                                                                                      |

---

## 2. Repository Architecture

### 2.1 Scaffolder Repository (`cloudcroft/`)

```text
cloudcroft/
├── packages/
│   └── create-cloudcroft/          # Published CLI (`bunx create-cloudcroft <app> [--web-only | --sqlite] [--skip-skills]`)
│       ├── src/
│       │   ├── cli.ts              # Arg parsing, interactive prompts, Windows-safe paths
│       │   ├── scaffold.ts         # Copy template/, apply the chosen variant, substitute tokens
│       │   ├── variants/           # Text edits, moves and removals behind --web-only and --sqlite
│       │   ├── skills.ts           # Optional external skill-pack installer (emil, jakub, mwg, agent-browser, pstack)
│       │   └── verify-env.ts       # Check Bun / agent-browser / lefthook availability
│       ├── overlays/               # Files each variant adds or replaces
│       └── test/
│           └── scaffold.e2e.test.ts # Stamps full + --sqlite + --web-only in temp dir, runs full gate suite
├── template/                       # LIVE, RUNNABLE, CI-TESTED reference monorepo (copied by CLI)
├── .oxlintrc.json                  # Self-enforced oxlint config loading template's anti-slop + dune rules on CLI code
├── .oxfmtrc.json                   # Shared oxfmt formatting config
├── lefthook.yml                    # <3s staged-only pre-commit for cloudcroft itself
├── bunfig.toml                     # `[install] linker = "isolated"`
├── tsconfig.json                   # Strict TS for packages/create-cloudcroft
├── AGENTS.md                       # <80 lines root guide for working on cloudcroft itself
├── CLAUDE.md                       # `@AGENTS.md`
├── docs/IMPLEMENTATION_PLAN.md     # This blueprint
└── .github/workflows/ci.yml        # Tests CLI + self-lint + template + negative rule fixtures on Windows & Ubuntu
```

### 2.2 Generated Project Layout (`<app-name>/` — mirrors `template/`)

```text
<app-name>/
├── apps/
│   ├── web/                        # Vite + React 19 (React Compiler) + TanStack Router & Query
│   │   ├── AGENTS.md               # <25 lines: web-only conventions & pointers
│   │   ├── vite.config.ts          # React Compiler plugin, manifest: true, Tailwind v4
│   │   ├── src/
│   │   │   ├── env.ts              # Single Zod-validated import.meta.env module
│   │   │   ├── api/
│   │   │   │   ├── client.ts       # SINGLE allowed `import type { AppType }` bridge for Hono RPC
│   │   │   │   ├── query.ts        # Approved TanStack Query client + typed query helpers
│   │   │   │   └── query-view.tsx  # Loading, empty, error and ready states of a query, all required
│   │   │   ├── routes/             # File-based TanStack Router pages, code split, typed URL state
│   │   │   ├── features/
│   │   │   │   └── <feature>/      # Self-contained vertical slice with public index.ts
│   │   │   ├── shared/             # App-local cross-feature utilities
│   │   │   └── dev/                # Dev-only (`import.meta.env.DEV`), excluded from prod imports
│   │   │       ├── showcase/       # /showcase: all UI primitives, all states, dark toggle, worst-case toggle
│   │   │       └── prototypes/     # /prototypes/$slug: keyboard-navigable design-grill variant picker
│   │   └── e2e/                    # Native Playwright journeys
│   └── api/                        # Hono on Bun (omitted when `--web-only`)
│       ├── AGENTS.md
│       └── src/
│           ├── env.ts              # Single Zod-validated process.env module
│           ├── index.ts            # Hono app export + `export type AppType = typeof routes`
│           └── routes/             # Schema-validated Hono routes + in-memory `app.request()` tests
├── packages/
│   ├── contracts/                  # Zod schemas the API and the web forms both check
│   ├── core/                       # Approved non-UI wrappers (EXEMPT from raw primitive bans)
│   │   ├── AGENTS.md
│   │   └── src/
│   │       ├── react/              # useMountEffect, useExternalSyncEffect, saved settings
│   │       ├── format/             # Dates, relative time and numbers
│   │       ├── timers/             # useTimeout, useInterval, useDebouncedValue, sleep(ms, signal)
│   │       ├── http/               # Typed fetch wrapper w/ timeout, AbortSignal, Zod parse; outside APIs w/ retry + stale fallback
│   │       ├── schema/             # parseBoundary / Result helpers + exhaustive(never)
│   │       └── logger/             # Structured logger (replaces console.log)
│   └── ui/                         # Base UI + shadcn/ui + Tokens (EXEMPT from raw HTML/token bans)
│       ├── AGENTS.md
│       ├── components.json         # shadcn monorepo config targeting Base UI
│       └── src/
│           ├── tokens.css          # Two-layer raw -> semantic light/dark tokens + Emil motion defaults
│           ├── primitives/         # Button, Input, Select, Textarea, Link, Dialog, Popover, Tooltip, Card, Skeleton, EmptyState, Toast, Form, Field, Checkbox, Switch, ConfirmDialog, Menu, CopyButton
│           └── index.ts
├── tools/
│   ├── oxlint/
│   │   ├── anti-slop/              # Vendored dmmulroy/anti-slop (~18 rules, safety-comment loophole disabled)
│   │   ├── dune/                   # Core 5 wrapper bans + t3code-style rules + Gap #6 suppression governance
│   │   ├── local/                  # App-specific gardening rules + example template + Vitest rule-tester
│   │   └── tests/                  # Positive/negative rule fixtures proving every rule catches slop
│   ├── verify/
│   │   ├── driver.ts               # Reusable agent-browser CLI wrapper (snapshot, vitals, console, screenshots)
│   │   ├── bundle-budget.ts        # Reads Vite manifest + Brotli compresses assets against 150/50/20 kB caps
│   │   └── agent-docs.test.ts      # Doc-drift gate: checks AGENTS.md citations, paths, and <=120-line cap
│   └── scripts/                    # Helper scripts
├── docs/
│   ├── feature-map.md              # User-facing sitemap of features, routes, states & test hooks
│   └── testing.md                  # Disclosed reference: behavior tests, fast-check, Playwright seams
├── .agents/
│   └── skills/
│       ├── verify-<app>/SKILL.md   # Model-invoked: Launch, Doctor, Drive, Evidence, Cleanup
│       ├── design-grill/SKILL.md   # User-invoked (`disable-model-invocation: true`)
│       ├── ui-polish/SKILL.md      # User-invoked router (`disable-model-invocation: true`)
│       ├── garden/SKILL.md         # User-invoked router (`disable-model-invocation: true`)
│       └── review-pr/SKILL.md      # User-invoked (`disable-model-invocation: true`)
├── .github/workflows/ci.yml        # Parallel <60s blocking PR gate
├── .oxlintrc.json                  # Unified oxlint config (bug-focused rules + jsPlugins + overrides)
├── .oxfmtrc.json                   # oxfmt formatting config
├── .dependency-cruiser.cjs         # Package, feature, cycle, dev-isolation & single-bridge walls
├── lefthook.yml                    # <3s staged-only pre-commit (oxfmt + oxlint + react-doctor)
├── bunfig.toml                     # `[install] linker = "isolated"`
├── turbo.json                      # Scoped & cached task graph
├── tsconfig.base.json              # Strict TS (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, etc.)
├── AGENTS.md                       # <80 lines root index (single source of truth)
├── CLAUDE.md                       # Literally one line: `@AGENTS.md`
└── DESIGN.md                       # Taste & aesthetic contract populated by `/design-grill` & `learn-taste`
```

---

## 3. Detailed Layer Specifications

### Layer 1: Approved Wrappers, Tokens & Folder Walls

1. **Core 5 Wrapper+Ban Pairs** (every error message names the exact replacement & cites `AGENTS.md`):
   - `dune/no-raw-effects`: Bans `useEffect` / `useLayoutEffect` (named AND `React.*` namespace calls) outside `packages/core/src/react/**` and `packages/ui/**`. Fix message points to TanStack Query, TanStack Router loaders/search params, render-time derivation, or `useMountEffect` / `useExternalSyncEffect` in `@<app>/core`.
   - `dune/no-raw-fetch`: Bans global `fetch` and `XMLHttpRequest` outside `packages/core/src/http/**` and `apps/web/src/api/**`. Fix message points to `apiClient` / `useApiQuery`.
   - `dune/no-raw-ui-elements`: Bans JSX `<button>`, `<input>`, `<select>`, `<textarea>`, `<a>` outside `packages/ui/**`. Fix message points to `@<app>/ui` (`Button`, `Input`, `Select`, `Textarea`, `Link`).
   - `dune/no-raw-timers`: Bans `setTimeout`, `setInterval`, `requestAnimationFrame`, `requestIdleCallback` outside `packages/core/src/timers/**` and `packages/ui/**`. Fix message points to abort-safe hooks/helpers in `@<app>/core`.
   - `dune/no-raw-env-and-console`: Bans `process.env`, `import.meta.env` outside `**/src/env.ts` and `console.*` outside `packages/core/src/logger/**`.
2. **Folder Walls (`.dependency-cruiser.cjs`, `tsPreCompilationDeps: true`):**
   - `no-circular`: Zero circular imports anywhere.
   - `packages-no-app-imports`: `packages/*` cannot import `apps/*`.
   - `core-no-ui-imports`: `packages/core` cannot import `packages/ui`.
   - `web-api-wall`: `apps/web` cannot import `apps/api` runtime code; `import type` from `@<app>/api` is permitted **only** inside `apps/web/src/api/client.ts`.
   - `features-stay-separate`: `apps/web/src/features/<A>` cannot import `apps/web/src/features/<B>` (move shared code to `apps/web/src/shared` or `packages/core`).
   - `no-prod-import-dev`: Nothing outside `apps/web/src/dev/**` (except the dev-guarded route registry) may import `apps/web/src/dev/**`.
3. **Emil Kowalski Craft Defaults in `packages/ui/src/tokens.css` & Primitives:**
   - Two-layer tokens: Layer 1 raw scales (`--raw-neutral-*`, `--raw-accent-*`) -> Layer 2 semantic roles (`--surface-canvas`, `--surface-elevated`, `--content-primary`, `--content-secondary`, `--content-tertiary`, `--border-subtle`, `--focus-ring`) with light + `.dark` themes.
   - Motion & physics defaults: `--ease-out-strong: cubic-bezier(0.23, 1, 0.32, 1)`, `--duration-button: 140ms`, `--duration-tooltip: 160ms`, `--duration-dropdown: 180ms`, `--duration-modal: 220ms`; Base UI popovers animate from `scale(0.95)` + `opacity: 0` using `--transform-origin` and `data-starting-style`/`data-ending-style`; `button:active { transform: scale(0.97) }`; `@media (hover: hover) and (pointer: fine)` on hover styles; `@media (prefers-reduced-motion: reduce)` disables spatial transform while retaining crisp opacity fades; `.metric { font-variant-numeric: tabular-nums }`, `.prose { max-width: 65ch }`, `100dvh` safe areas; `TooltipProvider` with initial delay + `0ms` adjacent delay; single mounted `<Toaster />` + `toast()`; `0ms` snap on keyboard-triggered power-tool actions.

### Layer 2: Static Analysis, Governance & Budgets

- **TypeScript (`tsconfig.base.json`):** `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, `noEmit`.
- **`oxlint` (`.oxlintrc.json`):**
  - Core categories enabled at error (`correctness`, `suspicious`, `perf`, `typescript`, `react`, `react-perf`, `jsx-a11y`, `import`, `unicorn`, `vitest`), `--deny-warnings`, `reportUnusedDisableDirectives: "error"`.
  - `jsPlugins`:
    1. `anti-slop` (vendored: `no-module-mocking`, `no-runtime-typeof`, `no-unknown-parameters`, `no-unknown-returns`, `no-unsafe-dictionary-type`, `no-chained-type-assertions`, `no-reflect-get`, `no-array-filter-map`; **disable** `require-safety-comment-for-type-assertion` so `as` casts stay strictly banned!).
    2. `dune` (Core 5 wrapper bans + `no-as-casts` (allows `as const`) + `no-low-value-comments` (`t3code`-style: bans commented-out code, restating comments, >3-line blocks; allows JSDoc on exported `packages/*` APIs & `TODO(#123)`) + `strict-suppression-format` (**closes Gap #6**: requires `reason: ... | expires: YYYY-MM-DD | approved-by: @handle` on `oxlint-disable` / `@ts-expect-error`, fails if expired, bans `@ts-ignore` / `@ts-nocheck`) + `no-unvalidated-json-parse`).
    3. `@shadcn/lint` (enforces semantic tokens & prevents component restyling in `apps/web`, **exempt** in `apps/web/src/dev/prototypes/**`!).
    4. `local` (starter scaffold for app-specific rules added via `/garden`).
- **Pre-commit (`lefthook.yml`, `piped: true`, target `<3s`):**
  1. `oxfmt {staged_files}` (`stage_fixed: true`)
  2. `bunx oxlint --deny-warnings {staged_files}`
  3. `bunx react-doctor@<pinned> apps/web --staged --scope changed --blocking error --no-score --no-telemetry --yes` (glob `apps/web/src/**/*.{ts,tsx}`)
- **CI (`.github/workflows/ci.yml`, parallel jobs, target `<60s`):**
  - `lint`: `oxfmt --check` + `oxlint --deny-warnings` + `depcruise` + `react-doctor` PR diff
  - `typecheck`: `turbo run typecheck` (`tsc --noEmit` across all workspaces)
  - `test`: `turbo run test` (Vitest unit/component + `fast-check` + `tools/oxlint/tests` + `tools/verify/agent-docs.test.ts`)
  - `build-and-budget`: `turbo run build` + `bun tools/verify/bundle-budget.ts` (asserts Brotli cold JS `<=150 kB`, route startup JS `<=50 kB`, first-view CSS `<=20 kB`)
  - `e2e`: Native Playwright smoke suite against built app

### Layer 3: Browser Verification & Testing

- **`verify-<app>` skill (`.agents/skills/verify-<app>/SKILL.md`):** Follows `pstack`'s Launch -> Doctor -> Drive -> Evidence -> Cleanup contract; uses `docs/feature-map.md` and `tools/verify/driver.ts` (wrapping `agent-browser` for `snapshot -i`, `click`, `vitals`, `console`, `errors`, and before/after screenshots).
- **Vitest + React Testing Library + `fast-check`:** One working behavior test in `apps/web`, one Hono `app.request()` API contract test in `apps/api`, and one spec-derived `fast-check` property test in `packages/core`.
- **Playwright:** Native Windows + Linux CI smoke test verifying rendered app, zero console/page errors, dark mode, and keyboard navigation.

### Layer 4: Progressive-Disclosure Agent Wiring & Routers

- **Root `AGENTS.md` (<80 lines, `writing-for-agents` style):**
  - One-line purpose + non-goals, exact scoped commands.
  - Bounded ownership line: _"You are the owner and long-term maintainer of this codebase, and its design is up to you. Keep changes scoped to the task; avoid drive-by refactors, renames, or cleanups."_
  - Positive-framed Rule->Enforcer table naming exact rule IDs (`dune/*`, `anti-slop/*`, `@shadcn/lint`, `depcruise`).
  - Crisp context pointers to `DESIGN.md`, `docs/feature-map.md`, `docs/testing.md`, and package `AGENTS.md` files.
- **4 User-Invoked Workflow Routers (`disable-model-invocation: true`, zero idle context load):**
  1. `/design-grill` — Intake messy refs/screenshots/links -> show three or four readings of the user's own words, then grill one design choice at a time (type, density, shape, color, signature, motion), scored 0–3, until it is specific enough to hand off (`docs/briefs/<slug>.md`) -> build 3–5 genuinely divergent full-viewport interactive variants in `apps/web/src/dev/prototypes/<slug>` (sandboxed from token lint) with keyboard switcher + tradeoff table -> `riff` / mix traits -> `keep` promotes winning tokens into `packages/ui/src/tokens.css`, records taste rules in `DESIGN.md` (`learn-taste`), moves production code into `apps/web/src/` passing all Layer 1+2 gates, cleans up prototypes. Works for both 0->1 direction and incremental features (e.g., "add a top nav bar").
  2. `/ui-polish` — Ordered pre-ship checklist routing to installed UI skills (`modern-web-guidance`, `better-interface`, `emil-design-eng` / `mobile-native` / `review-animations`, `break-ui`, `state-machine`, and `agent-browser` responsive/touch/3G verification with before/after screenshots).
  3. `/garden` — Explicit maintenance workflow routing to `pstack` `correct` (graduate 2x-repeated mistakes into tested `tools/oxlint/local/` rules + `AGENTS.md` table), `test-audit` / `prune-tests`, `deslop`, and `untangle-codebase`.
  4. `/review-pr` — Explicitly triggered diff review, capped at max 2–3 rounds, requiring `file:line` evidence for every finding.

---

## 4. Phased Implementation Roadmap

### Phase 0: Environment & Self-Enforcement Bootstrap

1. Ensure Bun is installed and on `PATH` (Windows: `powershell -c "irm bun.sh/install.ps1 | iex"`).
2. Bootstrap root `cloudcroft/` self-enforcement (`package.json`, `bunfig.toml` with `linker = "isolated"`, strict `tsconfig.json`, `.oxfmtrc.json`, `.oxlintrc.json`, `lefthook.yml`, root `AGENTS.md` + `CLAUDE.md` (`@AGENTS.md`)). Once `template/tools/oxlint/` exists in Phase 2, point root `.oxlintrc.json` at the shared `anti-slop` and non-React `dune` rules so `packages/create-cloudcroft` is self-enforced in CI.

### Phase 1: Workspace Skeleton & Layer 1 Foundations

1. Set up `template/` monorepo (`bunfig.toml` with `linker = "isolated"`, `turbo.json`, `tsconfig.base.json`, `apps/web`, `apps/api`, `packages/core`, `packages/ui`).
2. Implement `packages/core` wrappers (`useMountEffect`, `useExternalSyncEffect`, abort-safe timers, typed HTTP/Zod boundary helper, `logger`, `exhaustive`) + `fast-check` starter test.
3. Implement `packages/ui` with Base UI + shadcn/ui + Tailwind v4, two-layer `tokens.css` (with all Emil craft defaults), ~12 primitives, and `<Toaster />`.
4. Wire `apps/web` (Vite + React 19 + React Compiler + TanStack Router & Query + single-bridge Hono RPC `client.ts`) and `apps/api` (Hono + Zod + `app.request()` test), plus dev-only `/showcase` (with dark + worst-case toggles) and `/prototypes/$slug` (keyboard variant picker).

- **Exit Criteria:** `template/` boots locally (`bun dev`), `/showcase` and `/prototypes/demo` render cleanly, `tsc --noEmit` and `vitest` pass, and prod build strips `src/dev/**`.

### Phase 2: Layer 2 Aggressive Guardrails, Gap #6 Governance & Budgets

1. Configure `template/.oxlintrc.json` (bug-focused rules + `--deny-warnings` + `reportUnusedDisableDirectives: "error"`) and `template/.oxfmtrc.json`.
2. Vendor `dmmulroy/anti-slop` into `template/tools/oxlint/anti-slop/` (disabling `require-safety-comment-for-type-assertion`) and integrate `@shadcn/lint` with a sandbox exemption for `apps/web/src/dev/prototypes/**`.
3. Author `template/tools/oxlint/dune/` custom plugin (Core 5 wrapper bans + `no-as-casts` + `no-low-value-comments` + `no-unvalidated-json-parse` + `strict-suppression-format` closing Gap #6).
4. Wire root `cloudcroft/.oxlintrc.json` to load `anti-slop` + non-React `dune` rules against `packages/create-cloudcroft/**`.
5. Scaffold `template/tools/oxlint/local/` (template rule + Vitest rule-tester) and write comprehensive positive/negative tests in `template/tools/oxlint/tests/`.
6. Configure `template/.dependency-cruiser.cjs` (`tsPreCompilationDeps: true`) for all 6 walls + negative wall tests.
7. Implement `template/tools/verify/bundle-budget.ts` (Brotli `150/50/20 kB` check — tune starter chunks if needed so template starts comfortably under budget).
8. Configure `template/lefthook.yml` (`<3s` staged-only: `oxfmt` + `oxlint` + pinned `react-doctor --no-telemetry`) and CI workflows for both `cloudcroft/` and `template/`.

- **Exit Criteria:** Every negative fixture fails with an actionable fix-naming error; both `cloudcroft/` and `template/` pass 100% of lint, depcruise, `react-doctor`, and Brotli budget checks; pre-commit runs `<3s` on Windows.

### Phase 3: Layer 3 Verification & Layer 4 Progressive-Disclosure Harness

1. Author `template/tools/verify/driver.ts` wrapping `agent-browser` and `.agents/skills/verify-<app>/SKILL.md` + starter `docs/feature-map.md`.
2. Add native Playwright smoke test (`apps/web/e2e/smoke.spec.ts`) and `docs/testing.md`.
3. Write `template/AGENTS.md` (<80 lines), nested workspace `AGENTS.md` files (<25 lines), `CLAUDE.md` (`@AGENTS.md`), and starter `DESIGN.md`.
4. Author the 4 user-invoked router skills (`disable-model-invocation: true`): `/design-grill`, `/ui-polish`, `/garden`, `/review-pr`.
5. Implement `template/tools/verify/agent-docs.test.ts` (verifies every rule ID and path in `AGENTS.md` exists + `<=120`-line ceiling).

- **Exit Criteria:** `verify-<app>` runs end-to-end against local `template/` dev server capturing real `agent-browser` vitals & screenshots; `agent-docs.test.ts` and Playwright pass on Windows.

### Phase 4: `create-cloudcroft` CLI & End-to-End Smoke Suite

1. Implement `packages/create-cloudcroft` (copy `template/`, substitute app/package names & `verify-<app>`, `--web-only` pruning of `apps/api` + Hono bridge + `AGENTS.md` update, git + `lefthook install`, optional external skill-pack installer).
2. Write `packages/create-cloudcroft/test/scaffold.e2e.test.ts`: runs CLI for full-stack, `--sqlite` and `--web-only` into temp dirs, executes `bun install` and the full CI gate suite.

- **Exit Criteria:** Full-stack, `--sqlite` and `--web-only` generated repos pass every single check green on Windows and Linux CI with zero manual edits.

### Phase 5: Proof of Correctness — Real Agentic Bake-Off

1. Pick one concrete project from `Random Project Ideas.txt` (e.g., **Hormozian Timer** for `--web-only` or **Resume Refiner / Workplace Optimizer** for full-stack).
2. Run a Thorsten Ball-style control (`create-vite` + React + Tailwind) vs. treatment (`create-cloudcroft` with `/design-grill` -> build -> `verify-<app>` -> `/ui-polish`) comparison with a fresh low-context agent.
3. Score static defects, Brotli bundle size, `agent-browser vitals`, pre-commit/shipping friction, and visual craft. Graduate any repeated agent mistake into `tools/oxlint/dune/` before tagging v1.0.

---

## 5. Deferred to v2

- Brownfield / legacy M6 adoption mode (ESLint bulk suppressions / git-baseline fences).
- `cloudcroft sync` upstream rule-updater CLI.
- Sign-in and `gdp-ts` presets, databases other than SQLite, SSR (TanStack Start) preset, `@e2e-inc/e2e` WSL preset, and optional visual packs (`hairline`, `motion-design-skill`, `dream-loop`, `arena`).
