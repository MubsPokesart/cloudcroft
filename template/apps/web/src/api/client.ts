import type { AppType } from "@croft/api";
import { fetchWithTimeout } from "@croft/core/http";
import { hc, parseResponse } from "hono/client";
import { env } from "../env.ts";

/**
 * The single typed bridge to apps/api. Only this file may import from `@croft/api`, and only types.
 */
export const apiClient = hc<AppType>(env.apiBaseUrl, {
  fetch: (input: RequestInfo | URL, init?: RequestInit) => fetchWithTimeout(input, init),
});

/**
 * Awaits a typed `apiClient` call and returns its success body, typed from the API's 2xx responses.
 * Non-2xx responses reject with Hono's `DetailedError` (exposes `statusCode` and `detail`).
 */
export const readOk = parseResponse;

export type { StoryResults } from "@croft/api";
