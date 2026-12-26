---
name: verify-croft
description: Verify a croft UI change in a real browser before calling it done. Use after any change under apps/web or packages/ui, or when asked to check, verify, or screenshot the app. Captures agent-browser vitals, console output, page errors, and before/after screenshots.
---

# verify-croft

Prove the change works in a real browser. Static gates passing is not enough for UI work.
Follow the five steps in order; do not skip Cleanup.

## 1. Launch

- Start the dev stack from the repo root in the background: `bun run dev`
  (web on `http://localhost:5173`, API on `http://localhost:8787`).
- Wait until `http://localhost:5173/` responds and `http://localhost:8787/api/health` returns
  `{"status":"ok"}`. If a port is taken, reuse the server already on it only if it serves this
  checkout; otherwise stop it by PID.

## 2. Doctor

- `bunx agent-browser doctor` must pass. If Chrome is missing, run `bunx agent-browser install`.
- Read `docs/feature-map.md` and pick the routes and states your change touches. Dev-only
  routes (`/showcase`, `/prototypes/$slug`) are the fastest way to see every UI state.

## 3. Drive

- Capture evidence for each affected route:
  `bun run verify --url http://localhost:5173/<route> [--expect-text "<text>"] [--click "<css or @ref>"]... [--dark]`
- `--expect-text` waits for content that proves data arrived (for `/?q=typescript`: `"comments"`).
- `--click` takes CSS selectors (`button[aria-label='Switch to dark theme']`) or `@eN` refs from
  a fresh snapshot; it runs after the "before" screenshot.
- For multi-step flows, drive agent-browser directly with one session:
  `bunx agent-browser --session verify-croft open <url>`, then `snapshot -i`, `click @eN`,
  `fill @eN "<text>"`, `press Tab`, re-`snapshot -i` after every DOM change, and finish with
  `console`, `errors`, and `screenshot <path>`. Run `bunx agent-browser skills get core` once if
  you need the full command reference.
- Check both themes (`--dark`) and the `/showcase` "Worst case" toggle when touching
  `packages/ui`.

## 4. Evidence

- `bun run verify` exits non-zero on any console error/warning or uncaught page error and writes
  `.verify/<timestamp>/{before.png,after.png,snapshot.txt,evidence.json}` (gitignored).
- Open the screenshots and confirm the change is visible and nothing else regressed.
- Report per route: pass/fail, TTFB/FCP/LCP/CLS, console problems, page errors, and screenshot
  paths. A failure means the task is not done: fix it and re-run from Drive.

## 5. Cleanup

- `bunx agent-browser close --all`.
- Stop the dev servers you started (by PID, including turbo's child `vite` and `bun` processes on
  ports 5173 and 8787).
- Delete `.verify/` runs you no longer need; never commit them.
