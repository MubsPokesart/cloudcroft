import type { $ZodType, output } from "zod/v4/core";
import { parseJson } from "../schema/boundary.ts";

export const DEFAULT_TIMEOUT_MS = 10_000;

export class HttpError extends Error {
  override readonly name = "HttpError";
  readonly status: number;
  readonly url: string;

  constructor(status: number, url: string, statusText: string) {
    super(`HTTP ${status} ${statusText} for ${url}`);
    this.status = status;
    this.url = url;
  }
}

export interface FetchWithTimeoutInit extends RequestInit {
  readonly timeoutMs?: number;
}

function combineSignals(timeoutMs: number, signal: AbortSignal | null | undefined): AbortSignal {
  const timeout = AbortSignal.timeout(timeoutMs);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

/**
 * `fetch` with a mandatory timeout that also honors a caller-provided `AbortSignal`.
 * Pass it to SDKs that accept a custom fetch (for example the Hono RPC client).
 */
export function fetchWithTimeout(
  input: string | URL | Request,
  init: FetchWithTimeoutInit = {},
): Promise<Response> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, signal, ...rest } = init;
  return fetch(input, { ...rest, signal: combineSignals(timeoutMs, signal) });
}

export interface RequestJsonOptions<S extends $ZodType> extends Omit<FetchWithTimeoutInit, "body"> {
  readonly schema: S;
  readonly body?: unknown;
}

/**
 * Fetches `url` and validates the JSON body with `schema`. Rejects with `HttpError` for a non-2xx
 * response and `BoundaryError` for a body that is not JSON or does not match.
 */
export async function requestJson<S extends $ZodType>(
  url: string,
  options: RequestJsonOptions<S>,
): Promise<output<S>> {
  const { schema, body, headers: callerHeaders, ...init } = options;
  const headers = new Headers(callerHeaders);
  if (!headers.has("accept")) headers.set("accept", "application/json");
  if (body !== undefined && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }
  const response = await fetchWithTimeout(url, {
    ...init,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) {
    throw new HttpError(response.status, url, response.statusText);
  }
  const parsed = parseJson(`response from ${url}`, schema, await response.text());
  if (!parsed.ok) throw parsed.error;
  return parsed.value;
}
