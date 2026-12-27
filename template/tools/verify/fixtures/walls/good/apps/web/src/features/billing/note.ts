import { noteSchema } from "../../../../../packages/contracts/src/note.ts";

export const remaining = (text: string): number => noteSchema.max - text.length;
