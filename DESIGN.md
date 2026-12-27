# Design

The look comes from `src/ui/tokens.css`. The design grill changes it and adds rules below.

## Direction

- Default: professional, with a little taste. A few close neutrals, one plain typeface in two or three
  sizes, room to breathe. The app's own chrome stays quiet.
- One family of things carries nearly all the color and character. It belongs to this subject and
  tells someone something: what is late, who is next, how much is left. A tidy gray list with an
  accent button is unfinished.
- A brief in `docs/briefs/` wins over both. If it chooses no color, then size, weight and spacing
  carry the character.
- One accent for actions, links and focus. Content may have its own colors, but never color alone.

## Always

- Colors come from roles (`bg-surface-*`, `text-content-*`, `border-border-*`), each with a light and a
  dark value.
- Every edge lines up with another. Same thing, same word, same spacing.
- Every list has a loading, empty and failed state. `QueryView` asks for them.
- Nothing jumps. Numbers that change use `metric`; long text wraps with `wrap-anywhere`.
- Motion is under 300ms, only moves or fades, and stops for people who ask for less.
- Touch targets are at least 44px on touch screens.

## Learned

One line per decision: `- <rule> (<brief>, YYYY-MM-DD)`
