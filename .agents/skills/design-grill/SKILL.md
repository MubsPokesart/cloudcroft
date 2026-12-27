---
name: design-grill
description: Turn a vague look into exact design choices by showing screens and asking one question at a time, write a brief, then build it. Use when a look is vague or someone asks to be grilled.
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

## 2. Build

- Put the colors, type and motion in `src/ui/tokens.css`, light and dark. Ship the typeface with the app: `bun add @fontsource-variable/<name>` and import it in `src/main.tsx`, or people see a substitute. Add each decision under
  "Learned" in `DESIGN.md`.
- Build that one screen as a page in `src/pages/` with the controls from `src/ui/`. If a choice is still
  open, draw it both ways first and ask.
- Run `bun run check`, then put the pictures from `screenshots/` in your reply, next to the sketch
  they chose. Ask what is wrong with it, and go again until they say keep.
