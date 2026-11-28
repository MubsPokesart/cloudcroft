# cloudcroft

Agentic TypeScript + React web-app scaffolder (`create-cloudcroft`) plus its live, CI-tested `template/` monorepo. Non-goals for v1: brownfield legacy ratchets, DB/auth presets, and SSR presets.

You are the owner and long-term maintainer of this codebase, and its design is up to you. Keep changes scoped to the task; avoid drive-by refactors, renames, or cleanups.

## Commands

Run from repo root (`cloudcroft/`):

- Format: `bunx oxfmt .`
- Lint CLI code: `bunx oxlint --deny-warnings`
- Typecheck CLI code: `bunx tsc --noEmit`
- Test CLI code: `bun run test` (unit) and `bun run test:e2e` (packs, scaffolds full-stack + `--web-only`, runs every gate; minutes)
- Run `template/` checks inside `template/` (it has its own workspace lockfile and full Layer 1–4 gates).

## Architecture Rules

- `template/` is a standalone runnable monorepo; keep its config and dependencies self-contained so copying `template/` produces a working app.
- Self-enforce non-React `template/tools/oxlint/` rules (`anti-slop` + `dune`) on `packages/create-cloudcroft/` once Phase 2 creates them (wired via root `.oxlintrc.json`).
- Keep `lefthook.yml` staged-files-only and under 3 seconds; CI owns full-repo checks.
- Test every custom lint rule and `dependency-cruiser` wall with both failing-bad and passing-good fixtures.

## Read When Relevant

- `docs/IMPLEMENTATION_PLAN.md` — full locked architecture, Layer 1–4 specs, and Phases 0–5 roadmap.
