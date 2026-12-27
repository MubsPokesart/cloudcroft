# apps/api

Hono on Bun. The web app consumes it through the typed RPC bridge. Rules in `../../AGENTS.md`.

- `src/routes/<name>.ts`: one Hono sub-app per resource; validate every input with
  `zValidator` and a zod schema, then read `c.req.valid(...)` (`local/no-unvalidated-api-input`).
- Mount routes in `src/index.ts`; `AppType` is derived from that chain, so mount with chained
  `.route(...)` calls or the web client loses its types.
- `src/server.ts` is the Bun entry (CORS, error handler, logger). Keep logic out of it.
- `src/env.ts` is the only reader of `process.env`; log with `createLogger` from
  `@croft/core/logger`.
- Test contracts in memory with `routes.request(...)` next to the route
  (`src/routes/greetings.test.ts`); no server, no mocks.

Commands (from this folder): `bun run dev`, `bun run test`, `bun run typecheck`.
