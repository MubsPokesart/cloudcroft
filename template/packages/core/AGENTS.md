# packages/core

Approved non-UI wrappers. This package is exempt from the raw effect, timer, fetch, env and
console bans because it implements the replacements the rest of the repo must use.

- `src/react/`: `useMountEffect`, `useExternalSyncEffect`, `useTimeout`, `useInterval`,
  `useDebouncedValue`, `useNow`, and `createSavedSetting` + `useSavedSetting` (schema-checked storage).
- `src/timers/`: abort-safe `sleep`, `after`, `every`, `nextFrame`.
- `src/http/`: `requestJson` and `fetchWithTimeout` with timeout, `AbortSignal`, zod parsing;
  `createOutsideSource` adds retry, caching and a stale answer for APIs you do not control.
- `src/schema/`: `parseBoundary`, `assertBoundary`, `parseJson`, `Result`, `exhaustive`.
- `src/logger/`: `createLogger`, the only `console` caller.
- `src/format/`: `formatDay`, `formatDateTime`, `formatTimeAgo`, `formatNumber`; the locale lives here.

Each subpath is exported from `package.json` `exports`; add new ones there. Never import
`@croft/ui` or any app (`depcruise/core-no-ui-imports`). Document every export with JSDoc and
cover it with a behavior or `fast-check` property test.

Commands (from this folder): `bun run test`, `bun run typecheck`.
