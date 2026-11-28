---
name: review-pr
description: Evidence-based review of the current diff or a named pull request, capped at three rounds. User-invoked only.
disable-model-invocation: true
---

# /review-pr

1. **Scope**: review `git diff origin/main...HEAD` (or the PR the user names via
   `gh pr diff <n>`). Read each changed file in full, not just the hunks.
2. **Gates first**: run `bun run check`; for UI changes also `bun run e2e`. Gate failures are
   findings.
3. **Review** for, in priority order: wrong behavior, missing states or tests, broken walls or
   rules worked around (suppressions, `as` casts, wrappers bypassed), contract drift between
   `apps/api` and `apps/web`, docs out of date (`docs/feature-map.md`, `AGENTS.md`), then
   design drift from `DESIGN.md`.
4. **Report**: every finding cites `file:line`, states the impact, and proposes a concrete fix.
   No finding without evidence; no style nits that a formatter or linter would catch.
   Group as Blocking / Should fix / Optional.
5. **Rounds**: at most 3 review rounds per PR. After round 3, list what remains and stop; the
   user decides.
