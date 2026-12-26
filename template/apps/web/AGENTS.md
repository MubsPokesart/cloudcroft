# apps/web

Vite + React 19 (React Compiler) SPA with TanStack Router and Query. Rules in `../../AGENTS.md`.

- `src/routes/`: one thin file per page (typed URL state in `validateSearch`). The file name is the
  URL; `bun run dev` and `bun run build` rewrite `src/routeTree.gen.ts`, which you commit. Until
  then `tsc` says the new path "is not assignable to parameter of type `keyof FileRoutesByPath`".
- `src/features/<name>/`: one vertical slice per feature; import it only through its `index.ts`.
- `src/shared/`: app-local helpers used by two or more features.
- `src/api/client.ts` is the only file that may `import type` from the API; read data with
  `useApiQuery` (`src/api/query.ts`) and show it with `QueryView` (`src/api/query-view.tsx`).
- `src/dev/`: dev-only `/showcase` and `/prototypes/$slug`, stripped from production builds.
- `src/env.ts` is the only reader of `import.meta.env`.
- `sideEffects` in `package.json` drops unused modules from the build. List any file imported only
  for its effect (`import "./instrument.ts"`), or it runs in dev and is missing in production.
- Memoization is the compiler's job: skip `useMemo`/`useCallback` unless a profile proves need.

Commands (from this folder): `bun run dev`, `bun run test`, `bun run typecheck`, `bun run e2e`.

New route or state: add a Playwright journey in `e2e/` when it is user-critical and update
`../../docs/feature-map.md` in the same change.
