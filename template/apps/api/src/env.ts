import { assertBoundary } from "@croft/core/schema";
import { z } from "zod";

const EnvSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8787),
  WEB_ORIGIN: z.url().default("http://localhost:5173"),
  HN_API_URL: z.url().default("https://hn.algolia.com/api/v1"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.output<typeof EnvSchema>;

export const env: Env = assertBoundary("process.env", EnvSchema, process.env);
