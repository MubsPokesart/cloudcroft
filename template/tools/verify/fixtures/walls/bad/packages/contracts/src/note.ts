import { readFileSync } from "node:fs";
import { missing } from "../../core/src/missing.ts";

export const noteSchema = missing;
export const readNote = readFileSync;
