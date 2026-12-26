# Testing

Read this before adding or changing tests. Tests prove behavior a user or caller can observe;
they never restate the implementation.

## Which layer

| Change                        | Test                                         | Location                                                  | Run                           |
| ----------------------------- | -------------------------------------------- | --------------------------------------------------------- | ----------------------------- |
| Pure logic, parsers, wrappers | Vitest unit + `fast-check` property          | next to the source (`*.test.ts`)                          | `bun run test`                |
| React component / feature     | Vitest + React Testing Library (`happy-dom`) | `apps/web/src/features/<f>/*.test.tsx`                    | `bun run --cwd apps/web test` |
| API route                     | Hono `app.request()` in memory, no server    | `apps/api/src/routes/*.test.ts`                           | `bun run --cwd apps/api test` |
| User journey across web + API | Playwright against the production build      | `apps/web/e2e/*.spec.ts`                                  | `bun run e2e`                 |
| Lint rule or folder wall      | failing-bad + passing-good fixtures          | `tools/oxlint/tests/**`, `tools/verify/fixtures/walls/**` | `bun run --cwd tools test`    |
| Agent docs                    | doc-drift gate                               | `tools/verify/agent-docs.test.ts`                         | `bun run --cwd tools test`    |

## Seams instead of mocks

`anti-slop/no-module-mocking` bans `vi.mock`. Inject the dependency instead:

- Features take their API as a prop with a real default (`StorySearch({ api = storiesApi })`);
  tests pass a fake object implementing the same type.
- API routes come from `createRoutes(services)`; pass fakes and call `routes.request("/api/...")`.
- Outside APIs: save one real response next to the code (`hacker-news.fixture.json`) and stub
  `fetch` with it. Tests never use the live network.
- Timers: drive `@croft/core/timers` hooks with `vi.useFakeTimers()`; never sleep in tests.
- `tools/verify/driver.ts` takes a `Runner`; tests script agent-browser JSON replies.

## Property tests (`fast-check`)

Derive properties from the spec, not the code: round-trips (`parseJson(JSON.stringify(x)) = x`),
"never throws on arbitrary input", idempotence, ordering. See
`packages/core/src/schema/boundary.test.ts`. Keep the default run count; shrink failures into a
named regression `it(...)`.

## Assertions

- Query by accessible role and name (`getByRole("button", { name: "Save" })`); names
  are listed in `docs/feature-map.md`.
- Tests in `apps/web` run with the React Compiler on, like the build.
- One behavior per `it`; no conditionals in tests (`vitest/no-conditional-in-test`).
- Await user-visible outcomes (`findByText`, `expect(locator).toHaveText`), never fixed delays.

## Playwright

`apps/web/playwright.config.ts` builds the web app into `apps/web/e2e/dist`, serves it with `vite preview` on `:4173`,
and starts the API on `:8788` against `apps/api/src/stories/hacker-news.stand-in.ts`, a local stand-in for
Hacker News. Import `test` from `apps/web/e2e/journey.ts`: it fails a journey on any console
error/warning or uncaught page error. Journeys share one running API, so each saves its own story.
`accessibility.spec.ts` runs axe in both themes and checks that keyboard focus is visible;
add new routes and states to it. Install the browser once with `bunx playwright install chromium` (CI adds
`--with-deps`). Its ports are not the ones `bun run dev` uses, so both can run
at once, and no running server is reused.

## Live verification

For UI changes, finish with the `verify-croft` skill (`bun run verify --url ...`) to capture
vitals, console output, page errors, and before/after screenshots against the dev server.
