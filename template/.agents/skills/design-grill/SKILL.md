---
name: design-grill
description: Turn a vague look into exact design choices by showing screens and asking one question at a time, write a brief, prototype it, then promote the winner into tokens, DESIGN.md and production code. User-invoked only.
disable-model-invocation: true
---

# /design-grill

Use for a new product direction (0 to 1) or one incremental surface ("add a top nav bar").
Read `DESIGN.md` first; existing taste rules are constraints unless the user overrides them.

## 1. Grill: no brief, no build

People have taste before they have words for it. Show screens, get a reaction, find out why, and
write it down. Never fill a gap with a silent guess.

1. **Get the facts.** Open every link, image and video they gave you, `DESIGN.md` and the code. You
   need who opens this, the one thing they do, and realistic content. Ask a product question only if
   the answer changes the screen; state the rest as assumptions.
2. **Show before asking about style.** Draw three or four readings of their own words with the same
   content. "Sleek black" could be a watch face, a ledger or one huge number. Plain HTML and
   screenshots in a temporary folder are enough. Readings differ in type, density, shape and where
   color goes, not just hue; redo any that could be anyone's app. Put the pictures in your reply and
   ask: "Which is closest, and what is wrong with it?"
3. **Ask one question at a time**, about the least settled choice below, then stop and wait. Show two
   versions that differ only in that choice, and recommend one.

| Choice    | Settled when you know                                                 |
| --------- | --------------------------------------------------------------------- |
| Type      | The typeface, the weights, and the largest size against the smallest  |
| Density   | How much shows at once, what sits tight and what gets room            |
| Shape     | Lines, tone or space between things; corners; what lines up with what |
| Color     | The ground, how many colors, and what each one tells someone          |
| Signature | The one thing they would remember, and why it belongs to this subject |
| Motion    | What moves when they do the main thing                                |
| Avoid     | What would make them say "not that"                                   |

Score each and show the table when a score changes: `0` nothing, `1` a vague word ("clean"), `2`
something you can point at, `3` two designers would draw the same thing. Only the user raises a
score. Choices `DESIGN.md` already settles start at `3`.

- Turn each like, dislike or vague word into something on screen and check it: "Sloppy, so every
  edge should line up with another edge?"
- An answer outside your options is the most useful kind. Redraw with it before asking more.
- Say so when their answers disagree, or when a choice will hurt the screen. Then it is their call.
- No preference? Recommend the default in `DESIGN.md`.

Stop when Type, Color and Signature are at `3` and the rest at `2`: about five to eight questions for
a new direction, one or two for one surface. Stop at once if they say "just build it".

**Write the brief** to `docs/briefs/<slug>.md`, under a page: who and what, each choice as a rule with
exact values and their reason, what they rejected, sample content, your guesses, and anything still
open with your recommendation. Check that text contrast is at least 4.5:1. Get a yes. Someone who
missed the conversation must be able to build from the brief and `DESIGN.md` alone.

## 2. Diverge

- Create `apps/web/src/dev/prototypes/<slug>/index.tsx` with a named `prototype` export (contract:
  `apps/web/src/dev/prototypes/types.ts`; example: `apps/web/src/dev/prototypes/demo/index.tsx`).
  The route finds it automatically.
- If the grill settled the look, build that one screen, plus a variant for each choice still open.
  Otherwise build 3-5 genuinely different full-viewport variants. Each has an `id`, a `name` and a
  one-line `tradeoff`.
- Vary only what the brief and the learned rules in `DESIGN.md` leave open. Prototypes are sandboxed
  from token lint (`shadcn/*` rules are off there); `dune/*` rules still apply.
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
