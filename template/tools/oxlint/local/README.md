# `local/` — app-specific lint rules

Rules here encode mistakes that are specific to **this** app. `/garden` adds one when the same agent
mistake happens twice ("graduate 2× repeated mistakes into a tested rule").

## Add a rule

1. Copy `rules/no-hardcoded-api-paths.ts` to `rules/<rule-name>.ts`. Keep one rule per file.
2. Write a message that names the replacement and cites `AGENTS.md: local/<rule-name>`.
3. Register it in `index.ts` and enable it in the root `.oxlintrc.json` as
   `"local/<rule-name>": "error"`.
4. Add `../tests/local/<rule-name>.test.ts` with `RuleTester` cases: at least one **failing-bad**
   (`invalid`) and one **passing-good** (`valid`) case, plus any path exemptions via `filename`.
5. Add a row to the Rule → Enforcer table in `AGENTS.md`.
6. Run `bun run --cwd tools test` and `bun run lint`.

Generic rules belong in `dune/` (Core 5 wrapper bans and governance). Vendored `anti-slop/` stays
unmodified; record any divergence in `anti-slop/UPSTREAM.md`.
