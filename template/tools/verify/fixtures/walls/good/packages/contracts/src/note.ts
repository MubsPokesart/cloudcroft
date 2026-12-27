import { z } from "zod/mini";

export const noteText = z.string();
export const noteSchema = { max: 500 };
