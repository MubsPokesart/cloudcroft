# Feature map

User-facing sitemap: every route, the states it can be in, and the hooks that prove it works.
Update this file in the same change that adds, renames, or removes a route or feature state.
`verify-croft` reads it to decide what to drive.

## Production routes

| Route         | Source                                        | What the user sees                                               |
| ------------- | --------------------------------------------- | ---------------------------------------------------------------- |
| `/`           | `apps/web/src/routes/index.tsx`               | Welcome hero + `GreetingCard` (`apps/web/src/features/greeting`) |
| `*` (unknown) | `apps/web/src/routes/__root.tsx` (`NotFound`) | "Page not found" + link home                                     |

Shell (`apps/web/src/routes/__root.tsx`): primary nav (`croft` home link, dev links in dev only) and a theme
toggle button labelled "Switch to dark theme" / "Switch to light theme". The theme is stored in
`localStorage["theme"]` and applied before paint by `index.html`.

### `apps/web/src/features/greeting`

| State       | Trigger                                      | Visible result                                            |
| ----------- | -------------------------------------------- | --------------------------------------------------------- |
| loading     | first render, name change (debounced 250 ms) | skeleton inside the `status` output                       |
| ready       | `GET /api/greetings?name=` succeeds          | "Hello, &lt;name&gt;!" in the `status` output             |
| load-failed | request fails or returns non-2xx             | "Could not load the greeting." (danger text)              |
| empty name  | input cleared                                | lookup falls back to `world`; "Save greeting" is disabled |
| saved       | submit → `POST /api/greetings` 201           | toast "Greeting saved" (success)                          |
| save-failed | POST rejects                                 | toast "Could not save greeting" (error)                   |

API contract: `apps/api/src/routes/greetings.ts` (`name` is trimmed, 1–64 chars, defaults to
`world`). Web bridge: `apps/web/src/api/client.ts` → `apps/web/src/features/greeting/api.ts`.

## Dev-only routes (stripped from production builds)

| Route               | Source                                 | Purpose                                                                                                                               |
| ------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/showcase`         | `apps/web/src/dev/showcase/page.tsx`   | Every `@croft/ui` primitive in every state; "Dark mode" and "Worst case" (long, unbroken labels) toggles                              |
| `/prototypes/$slug` | `apps/web/src/dev/prototypes/page.tsx` | `/design-grill` variant picker: `←`/`→` or `1`–`9` switch variants, `t` toggles the tradeoff table; unknown slugs list the known ones |

Prototypes live in `apps/web/src/dev/prototypes/<slug>/index.tsx` (starter: `demo`).

## Test hooks

| Hook                                                    | Covers                                                                                                                                     |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `apps/web/e2e/smoke.spec.ts`                            | `/` renders with a live greeting, zero console/page errors, dark mode persists, keyboard-only greeting journey, `/showcase` absent in prod |
| `apps/web/src/features/greeting/greeting-card.test.tsx` | ready (default name), typed lookup + saved, empty-name disable — via an injected fake API                                                  |
| `apps/api/src/routes/greetings.test.ts`                 | API contract via in-memory `app.request()`                                                                                                 |
| `bun run verify --url <url>`                            | live evidence: vitals, console, page errors, before/after screenshots                                                                      |

Accessible names are the test hooks: prefer `getByRole(role, { name })` over test IDs.
