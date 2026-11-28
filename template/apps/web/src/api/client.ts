import type { AppType } from "@croft/api";
import { fetchWithTimeout } from "@croft/core/http";
import { hc } from "hono/client";
import { env } from "../env.ts";

/**
 * The single typed bridge to apps/api. Only this file may import from `@croft/api`, and only types.
 */
export const apiClient = hc<AppType>(env.apiBaseUrl, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetchWithTimeout(input, init),
});

export type { Greeting } from "@croft/api";
