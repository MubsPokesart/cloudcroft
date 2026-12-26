# packages/ui

Base UI + shadcn/ui primitives on Tailwind v4. The only place raw `<button>`, `<input>`,
`<select>`, `<textarea>` and `<a>` may appear.

- `src/tokens.css`: raw scales feed semantic roles (`--surface-*`, `--content-*`,
  `--border-*`, `--focus-ring`) with light and `.dark` values, plus motion tokens.
- `src/primitives/`: one file per primitive; export it from `src/index.ts`.
- Motion: `--ease-out-strong`, size-matched `--duration-*`, `transform`/`opacity` only, honor
  `prefers-reduced-motion`; keyboard-triggered actions snap via `snapKeyboardAction`.
- Feedback: one mounted `<Toaster />`; call `toast()`.
- Forms: `Form` takes a zod schema; `Field`, `Checkbox` and `Switch` names must match its keys.
  An `Input`, `Textarea` or `Select` goes inside a `Field`. Return `{ errors: { name: message } }`
  from `onSubmit` for what the server turned down. Rules live in the schema only: `type="email"` or
  `type="url"` makes the browser answer first, so use `inputMode` for the phone keyboard.
- Actions: `ConfirmDialog` before deleting, `Menu` for more than two, `CopyButton` for copying.

New primitive: generate with the shadcn CLI (`components.json` targets Base UI), use semantic
tokens only, add every state to `/showcase` (`apps/web/src/dev/showcase/page.tsx`), and add a
behavior test to `src/primitives.test.tsx`. Taste rules live in `../../DESIGN.md`.

Commands (from this folder): `bun run test`, `bun run typecheck`.
