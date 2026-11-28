---
name: garden
description: Explicit maintenance pass that turns repeated agent mistakes into tested lint rules and trims slop, dead tests and tangles. User-invoked only.
disable-model-invocation: true
---

# /garden

Maintenance only: no feature work in the same change. Use the named skill if installed
(`pstack` pack); otherwise follow the fallback. One focused commit per step.

1. **Correct** (`pstack` `correct`): find mistakes seen at least twice (review comments, reverted
   diffs, repeated fixes). For each, graduate it into a rule:
   - Add `tools/oxlint/local/rules/<rule>.ts` (copy `no-hardcoded-api-paths.ts`), register it in
     `tools/oxlint/local/index.ts`, enable `local/<rule>` in `.oxlintrc.json`.
   - Add a failing-bad and passing-good RuleTester suite in `tools/oxlint/tests/local/` and a
     CLI fixture under `tools/oxlint/tests/fixtures/{bad,good}/`.
   - Add a row to the `AGENTS.md` rules table. The message must name the fix.
   - Import-boundary mistakes become a wall in `.dependency-cruiser.cjs` with fixtures in
     `tools/verify/fixtures/walls/` instead.
2. **Tests** (`test-audit`, `prune-tests`): delete tests that restate implementation or never
   fail; add the missing behavior test the audit names. Follow `docs/testing.md`.
3. **Deslop** (`deslop`): remove dead exports, needless wrappers, defensive code for impossible
   states, and comments that restate code.
4. **Untangle** (`untangle-codebase`): fix files over ~300 lines, features reaching into each
   other, and misplaced shared code (`apps/web/src/shared` vs `packages/core`).

Every step ends with `bun run check` green. Report the rules added and lines removed.
