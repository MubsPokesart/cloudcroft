# packages/contracts

Zod schemas that the API and the web app both check, so a form and its endpoint cannot disagree.

- `src/blocks.ts`: `shortText`, `longText`, `formNumber`, `webUrl`, and `optionalField` around any of
  them. Add a block when a second schema needs it.
- `src/<resource>.ts`: schemas for one resource, composed from the blocks. Export the inferred
  type next to each schema and re-export both from `src/index.ts`.
- Use zod's mini build and give every check a message: these run in the first page load, and mini ships
  no default messages.
- Only shapes that cross the wire or get stored belong here. This package imports nothing but zod
  (`depcruise/contracts-stay-plain`).

Commands (from this folder): `bun run test`, `bun run typecheck`.
