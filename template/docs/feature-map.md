# Feature map

User-facing sitemap: every route, the states it can be in, and the hooks that prove it works.
Update this file in the same change that adds, renames, or removes a route or feature state.
`verify-croft` reads it to decide what to drive.

## Production routes

| Route         | Source                                        | What the user sees                                                                              |
| ------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `/`           | `apps/web/src/routes/index.tsx`               | Hacker News search. `?q=` holds the search; a value that cannot be searched counts as no search |
| `/saved`      | `apps/web/src/routes/saved.tsx`               | The saved stories, newest first                                                                 |
| `*` (unknown) | `apps/web/src/routes/__root.tsx` (`NotFound`) | "Page not found" + link home                                                                    |

Shell (`apps/web/src/routes/__root.tsx`): primary nav (`croft` home link, "Saved", dev links in dev only) and a
theme toggle button labelled "Switch to dark theme" / "Switch to light theme". The theme follows the
system until the toggle is used; the choice is stored in `localStorage["theme"]` and applied before
paint by `index.html`.

### `apps/web/src/features/stories`

An example feature that uses the shared pieces end to end. Replace it with your own.

Search (`/`):

| State              | Trigger                                                        | Visible result                                                                                                        |
| ------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| no search          | no `?q=`                                                       | "Find something worth reading"                                                                                        |
| invalid            | submit an empty "Topic"                                        | "Search is required." on the field, which gets focus                                                                  |
| loading            | `?q=` set                                                      | skeleton rows and a `status` reading "Loading"                                                                        |
| ready              | `GET /api/stories?q=` succeeds                                 | "Results" list: title link, points, comments, age, "Save" button                                                      |
| nothing found      | no matches                                                     | "No stories found for “…”"                                                                                            |
| stale              | Hacker News is down but was read before                        | "Hacker News is not answering. These results are from …" above the results                                            |
| failed             | Hacker News is down and nothing was read yet, or no connection | alert "Could not search Hacker News." with "Try again"                                                                |
| saved              | dialog "Save story" submitted                                  | toast "Story saved"; the row says "Saved" and its button becomes "Edit"                                               |
| saved list missing | `GET /api/saved-stories` fails                                 | alert "Could not load your saved stories, so saving is off for now." with "Try again"; "Save" and "Edit" are disabled |

Saved (`/saved`):

| State       | Trigger                                      | Visible result                                                                                     |
| ----------- | -------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| empty       | nothing saved                                | "Nothing saved yet" with a link to the search                                                      |
| ready       | `GET /api/saved-stories` succeeds            | "Saved" list: title link, note, "Copy link", "More" menu                                           |
| copied      | "Copy link"                                  | the button reads "Copied", or "Could not copy" when the browser refuses                            |
| editing     | "More" → "Edit"                              | dialog "Save story" with the current title and note                                                |
| removed     | "More" → "Remove" → "Remove story" confirmed | the story disappears and focus moves to the page heading                                           |
| failed      | save or remove is rejected                   | the dialog stays open with "That did not go through. Try again."                                   |
| out of date | reading the list again fails                 | the list stays, with an alert that it may be out of date; "Edit" and "Remove" wait for a good read |

Both pages read the saved list again when they open and when the reader comes back to the tab, so
changes start from what another tab saved. With two windows side by side, the last save wins.

API: `apps/api/src/routes/stories.ts` and `apps/api/src/routes/saved-stories.ts`, checked by the
schemas in `packages/contracts/src/stories.ts`. Saved stories live in memory
(`apps/api/src/stories/saved-stories.ts`): every visitor shares one list and a restart clears it.
Web bridge: `apps/web/src/api/client.ts` → `apps/web/src/features/stories/api.ts`.

## Dev-only routes (stripped from production builds)

| Route               | Source                                 | Purpose                                                                                                                               |
| ------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `/showcase`         | `apps/web/src/dev/showcase/page.tsx`   | Every `@croft/ui` primitive in every state; "Dark mode" and "Worst case" (long, unbroken labels) toggles                              |
| `/prototypes/$slug` | `apps/web/src/dev/prototypes/page.tsx` | `/design-grill` variant picker: `←`/`→` or `1`–`9` switch variants, `t` toggles the tradeoff table; unknown slugs list the known ones |

Prototypes live in `apps/web/src/dev/prototypes/<slug>/index.tsx` (starter: `demo`).

## Test hooks

| Hook                                             | Covers                                                                                                            |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------- |
| `apps/web/e2e/smoke.spec.ts`                     | dark mode persists and syncs across tabs, blocked storage, `/showcase` absent in prod                             |
| `apps/web/e2e/stories.spec.ts`                   | search in the URL, outage and recovery, saving, editing and removing with only the keyboard                       |
| `apps/web/e2e/accessibility.spec.ts`             | axe in both themes on the search, dialogs, menu and saved list; visible focus outlines                            |
| `apps/web/src/features/stories/stories.test.tsx` | form errors, save then edit, saving switched off, stale notice, repeated search, remove, via an injected fake API |
| `apps/web/src/api/query-view.test.tsx`           | every `QueryView` state                                                                                           |
| `apps/web/src/api/client.test.ts`                | a web page is not taken for an answer                                                                             |
| `apps/web/src/api/query.test.ts`                 | which failures are asked again                                                                                    |
| `apps/api/src/routes/stories.test.ts`            | API contract via in-memory `routes.request()`                                                                     |
| `apps/api/src/stories/hacker-news.test.ts`       | reading a real saved Hacker News response; stale results                                                          |
| `bun run verify --url <url>`                     | live evidence: vitals, console, page errors, before/after screenshots                                             |

Accessible names are the test hooks: prefer `getByRole(role, { name })` over test IDs.
