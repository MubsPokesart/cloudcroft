# Agent guide

A starting point for a web app people use. The goal is to get from an idea to something that works, fast,
so the quickest way to add something here should also be the right one.
The Hacker News pages are an example: copy how they work, then delete them, their tests and their entry
in `src/server/migrations.ts`.

## Where things go

| To add             | Do this                                                                            |
| ------------------ | ---------------------------------------------------------------------------------- |
| A page             | Add `src/pages/<address>.tsx`. The file is the page; there is nothing to register  |
| An API route       | Add `src/server/<thing>.ts`, then one `.route()` line in `src/server/api.ts`       |
| A saved field      | Add an entry at the end of `src/server/migrations.ts`. Never edit one that has run |
| A form or its API  | One schema in `src/shared/`, used by both `Form` and `zValidator`                  |
| Data on a page     | A query in `src/api.ts`, `useQuery` it, show it with `QueryView`                   |
| Another site       | `fetchJson(url, schema)` on the server. Save one real answer and test with it      |
| Code for two pages | A folder named after what it is about, such as `src/timer/`                        |
| A control          | `src/ui/`. See them all at `/showcase`                                             |

## Where data lives

Decide this first, from who needs to see it:

- **Only this person, in this browser** (a timer, a calculator, a draft): `createLocalStore`. Do not add
  API routes. The app then needs no server: `bun run build` and put `dist/` on any static host.
  If losing the data would hurt, add `BackupButtons`: Safari deletes it after 7 days of use without a visit.
- **Other devices, other people, or a key that must stay secret**: the API and its SQLite database.

## Done means

`bun run check` passes, and you have looked at the pictures it left in `screenshots/`.
New pages are checked by themselves, except ones with a `$` in the address. Add those, and any state that
needs an address, to `STATES` in `e2e/pages.spec.ts`. For a new thing people do, add a test like the ones in `e2e/stories.spec.ts`.

- Fixing a bug: first write a test that fails because of it.
- Never weaken a test, or shape code around one, to get it to pass. If a test looks wrong or the task looks
  impossible, stop and say so.
- `void` and an empty `.catch` hide a failed promise. Show the failure, or let it throw.
- Lint messages say what to use instead. If a rule rejects good code, say so and turn it off; do not
  bend the code.
- The same mistake twice: make it impossible by design, then by types, and only then by lint.
- Read request bodies through `zValidator` and `c.req.valid`, never `c.req.json<Shape>()`.
- Server code also runs on Node in development, so use `node:` modules and not `Bun`.
- Prefer removing to adding. No option, cache or wrapper until something needs it.

## Design

Read `DESIGN.md` before changing how anything looks. If the look is vague, or someone asks to be
grilled, follow `.agents/skills/design-grill/SKILL.md` before building.
