# DESIGN.md

Taste contract for croft. `/design-grill` and `learn-taste` append to it; every UI change
follows it. Tokens are the source of truth: `packages/ui/src/tokens.css`.

## Direction

- Default: professional, with a little taste. A few close neutrals with a slight temperature, light
  or dark; one plain typeface in two or three sizes; panels split by small steps of tone and
  hairlines; room to breathe; chrome recedes.
- A brief (`docs/briefs/<slug>.md`) or a learned rule below can choose another feeling.
- Let one family of things carry nearly all the color and character. It belongs to this subject, is
  beautifully made, and tells someone something: what is late, who acts next, how much is left.
  Soften its colors, but keep them alive. Without a brief, a tidy gray list with an accent button is
  unfinished. A brief may choose no color; then size, weight and spacing must carry the character.
- One interface accent, for actions, links and focus. Content may have its own meaningful colors
  through semantic roles; never rely on color alone.
- Density: comfortable on desktop, generous touch targets (>= 44px) on touch screens.

## Color

- Use semantic roles only, through Tailwind utilities generated from them: `bg-surface-*`,
  `text-content-*`, `border-border-*`, `ring-focus-ring`. Raw `--raw-*` scales exist only to
  feed roles; `shadcn/no-raw-colors` blocks hex, rgb and palette classes in app code.
- Every role has light and `.dark` values. Check both (`/showcase` "Dark mode" toggle).
- Danger and success roles are for status, not emphasis.

## Typography

- `--font-sans` for UI, `--font-mono` for code and IDs.
- Headings `text-balance`; paragraphs `text-pretty` with the `prose` utility (65ch measure).
- Numbers that change in place use the `metric` utility (tabular figures).

## Motion

- Easing `--ease-out-strong` (`cubic-bezier(0.23, 1, 0.32, 1)`); durations matched to size:
  `--duration-button` 140ms, `--duration-tooltip` 160ms, `--duration-dropdown` 180ms,
  `--duration-modal` 220ms. Nothing over 300ms.
- Animate `transform` and `opacity` only. Popovers grow from `scale(0.95)` at their trigger's
  `--transform-origin`; buttons press to `scale(0.97)`.
- Hover styles only under `@media (hover: hover) and (pointer: fine)`.
- `prefers-reduced-motion: reduce` keeps opacity fades and drops spatial movement.
- Keyboard-triggered power actions snap (`--duration-snap`, `snapKeyboardAction`).
- Tooltips: delay the first, show adjacent ones instantly (`TooltipProvider`).

## Layout and states

- Full-height layouts use the dynamic viewport (`min-h-screen-safe`) and safe-area insets.
- Every data view designs loading (`Skeleton`), empty (`EmptyState`), error and success states;
  list them in `docs/feature-map.md`.
- Long, unbroken user content must not break layouts: check `/showcase` "Worst case".
- Feedback goes through `toast()`; never stack custom banners.

## Taste rules (learned)

Append one line per rule from `/design-grill` `keep` or `learn-taste`:
`- <rule> (source: <prototype slug or PR>, YYYY-MM-DD)`

- (none yet)
