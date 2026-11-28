import { assertBoundary } from "@croft/core/schema";
import { z } from "zod/mini";

const ClientEnvSchema = z.object({
  VITE_API_URL: z.optional(z.url()),
  MODE: z.string(),
});

const parsed = assertBoundary("import.meta.env", ClientEnvSchema, import.meta.env);

export const isDev: boolean = import.meta.env.DEV;

export const env = {
  mode: parsed.MODE,
  apiBaseUrl: parsed.VITE_API_URL ?? globalThis.location.origin,
} as const;
