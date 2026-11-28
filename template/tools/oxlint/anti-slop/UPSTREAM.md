# Vendored `anti-slop`

- Upstream: https://github.com/dmmulroy/anti-slop (MIT, see `LICENSE`)
- Commit: `63dbb09`
- Vendored: `index.ts`, the 18 generic `rules/`, `shared/`, `vendor/eslint-stylistic/` and their
  tests (now in `../tests/anti-slop/`). The Effect-specific rules were not vendored.

## Local modifications

- Test imports rewritten from `../src/...` to `../../anti-slop/...`; the pnpm-specific
  `require-readable-spacing-cli.test.ts` was dropped. Rule sources are unmodified.
- `tsconfig.json` mirrors upstream's looser flags (no `exactOptionalPropertyTypes`,
  `noUncheckedIndexedAccess` or `noPropertyAccessFromIndexSignature`), so the code typechecks
  without edits.
- Excluded from `oxlint` and `oxfmt` (`ignorePatterns`) to keep diffs against upstream clean.

## Disabled rules (in `.oxlintrc.json`)

| Rule | Why |
| --- | --- |
| `require-safety-comment-for-type-assertion` | A safety comment would legitimise `as` casts; `dune/no-as-casts` bans them outright. |
| `require-readable-spacing` | Formatting is owned by `oxfmt`. |
| `no-conditional-empty-object-spread` | Conflicts with `exactOptionalPropertyTypes`, where `...(x ? { k: x } : {})` is the idiomatic way to omit a key. |

## Updating

Re-copy from upstream, re-apply the import rewrite, run `bun run --cwd tools test` and
`bun run --cwd tools typecheck`, and update the commit above.
