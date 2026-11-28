---
name: design-grill
description: Turn messy references into a chosen visual direction by building divergent, interactive prototypes, then promote the winner into tokens, DESIGN.md and production code. User-invoked only.
disable-model-invocation: true
---

# /design-grill

Use for a new product direction (0 to 1) or one incremental surface ("add a top nav bar").
Read `DESIGN.md` first; existing taste rules are constraints unless the user overrides them.

## 1. Intake

- Collect every reference the user gives (screenshots, links, words). Open links and images.
- Name 2-3 aesthetic tensions they pull between (calm vs. loud, dense vs. airy, editorial vs.
  utilitarian). Confirm the tensions with the user in one short message before building.

## 2. Diverge

- Pick a kebab-case slug. Create `apps/web/src/dev/prototypes/<slug>/index.tsx` with a named
  `prototype` export (contract: `apps/web/src/dev/prototypes/types.ts`; example:
  `apps/web/src/dev/prototypes/demo/index.tsx`). The route finds it automatically.
- Build 3-5 genuinely different full-viewport variants, each with an `id`, a `name` and a
  one-line `tradeoff`. Vary layout, type scale, density and color, not just the accent.
- Prototypes are sandboxed from token lint (`shadcn/*` rules are off there), so explore freely;
  `dune/*` rules still apply.
- Open `/prototypes/<slug>`: `←`/`→` or `1`-`9` switch variants, `t` shows the tradeoff table.
  Capture each variant with `bun run verify --url http://localhost:5173/prototypes/<slug>`
  (add `--click` steps or drive agent-browser to switch variants).

## 3. Riff

- The user reacts ("riff on 2 with the type of 3"). Mix traits into new variants in the same
  file. Repeat until the user says `keep <variant>`.

## 4. Keep

- Promote the winner's colors, type and motion into semantic tokens in
  `packages/ui/src/tokens.css` (raw scale, then role, light and `.dark`).
- Record each taste decision as a rule under "Taste rules (learned)" in `DESIGN.md`. Use the
  `learn-taste` skill if installed.
- Rebuild the surface in production code under `apps/web/src/features/<feature>/` with
  `@croft/ui` primitives and semantic utilities only. Update `docs/feature-map.md`.
- Pass `bun run check`, `bun run e2e`, and the `verify-croft` skill in both themes.
- Delete `apps/web/src/dev/prototypes/<slug>/` unless the user wants it kept for reference.
