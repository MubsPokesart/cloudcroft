import { noteSchema } from "../../../packages/contracts/src/note.ts";

export type AppType = { readonly ok: true };
export const handler = (): number => noteSchema.max;
