---
name: ui-polish
description: Ordered pre-ship polish pass for a UI change, routing to installed design and verification skills with before/after evidence. User-invoked only.
disable-model-invocation: true
---

# /ui-polish

Run in order on the routes the change touches (find them in `docs/feature-map.md`). Capture a
"before" with `bun run verify --url <route>` first. For each step, use the named skill if it is
installed; otherwise apply the fallback checklist yourself. Fix findings before moving on.

1. **Platform fit** (`modern-web-guidance`): semantic HTML via `@croft/ui`, native behaviors
   (form submit, `Escape` closes overlays, focus return), no layout shift.
2. **Interface craft** (`better-interface`): hierarchy, spacing rhythm, alignment, copy that
   names actions ("Save greeting", not "Submit"), every state from `DESIGN.md` present.
3. **Motion** (`emil-design-eng`, `review-animations`; `mobile-native` for touch): only the
   tokens in `DESIGN.md`, `transform`/`opacity` only, reduced-motion fallback, nothing over
   300ms, keyboard actions snap.
4. **Break it** (`break-ui`): worst-case content (`/showcase` "Worst case"), empty and
   error states, double submits, slow and failed requests.
5. **State logic** (`state-machine`): impossible states unrepresentable; loading, error and
   success are mutually exclusive in the UI.
6. **Verify** (`agent-browser`): with one session, check 375px, 768px and 1280px widths
   (`set viewport <w> <h>`), dark mode and reduced motion (`set media dark reduced-motion`),
   touch (`set device "iPhone 12"`), a failing API (`network route "**/api/**" --abort`) and
   offline (`set offline on`); go keyboard-only through the main journey. On a 3G-class
   connection the loading state must appear within a frame and the layout must not shift.
   Save before/after screenshots.

Finish with `bun run check`, `bun run e2e`, and a short report: what changed per step and the
before/after screenshot paths.
