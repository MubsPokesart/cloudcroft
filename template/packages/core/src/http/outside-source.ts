import type { $ZodType, output } from "zod/v4/core";
import { BoundaryError } from "../schema/boundary.ts";
import { sleep } from "../timers/timers.ts";
import { DEFAULT_TIMEOUT_MS, HttpError, requestJson } from "./request.ts";

const DAY_MS = 86_400_000;
const RETRY_DELAYS_MS = [250, 1000] as const;
const MAX_CACHED_URLS = 100;

export interface OutsideSourceOptions<S extends $ZodType> {
  readonly schema: S;
  /** An answer younger than this is served without calling the outside API. */
  readonly freshForMs: number;
  /** An answer younger than this stands in when the outside API fails. One day by default. */
  readonly staleForMs?: number;
  /** Total time for one read, retries included. */
  readonly timeoutMs?: number;
  /** API keys belong here: errors quote the URL. */
  readonly headers?: Readonly<Record<string, string>>;
}

export interface OutsideData<T> {
  readonly data: T;
  readonly fetchedAt: Date;
  /** Why an older answer was served, or `null` when the answer is current. Log it. */
  readonly staleBecause: Error | null;
}

interface CachedAnswer<T> {
  readonly data: T;
  readonly fetchedAt: Date;
}

function isWorthRetrying(error: unknown): boolean {
  if (error instanceof HttpError) return error.status === 408 || error.status >= 500;
  return !(error instanceof BoundaryError);
}

/** GitHub, for one, says "too many requests" with 403. */
const RATE_LIMITED = new Set([403, 429]);

/** Any other 4xx is a definite answer about our own request, which old data would only hide. */
function isOutage(error: unknown): boolean {
  return !(error instanceof HttpError) || RATE_LIMITED.has(error.status) || isWorthRetrying(error);
}

function isYoungerThan(answer: CachedAnswer<unknown>, ageMs: number): boolean {
  return Date.now() - answer.fetchedAt.getTime() < ageMs;
}

/**
 * Reads JSON from an API you do not control: checked by `schema`, bounded in time, retried twice on
 * failures that may pass, cached per URL, and answered from the last good copy during an outage.
 * Create one per endpoint at module or app start; the returned function owns the cache.
 */
export function createOutsideSource<S extends $ZodType>({
  schema,
  freshForMs,
  staleForMs = DAY_MS,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  headers = {},
}: OutsideSourceOptions<S>): (url: string) => Promise<OutsideData<output<S>>> {
  const answers = new Map<string, CachedAnswer<output<S>>>();
  const inFlight = new Map<string, Promise<CachedAnswer<output<S>>>>();

  async function request(url: string): Promise<output<S>> {
    const deadline = Date.now() + timeoutMs;
    for (let attempt = 0; ; attempt += 1) {
      try {
        const remainingMs = Math.max(1, deadline - Date.now());
        return await requestJson(url, { schema, headers, timeoutMs: remainingMs });
      } catch (error) {
        const delayMs = RETRY_DELAYS_MS[attempt];
        const outOfTries = delayMs === undefined || Date.now() + delayMs >= deadline;
        if (outOfTries || !isWorthRetrying(error)) throw error;
        await sleep(delayMs);
      }
    }
  }

  async function refresh(url: string): Promise<CachedAnswer<output<S>>> {
    const answer = { data: await request(url), fetchedAt: new Date() };
    answers.delete(url);
    answers.set(url, answer);
    const [oldest] = answers.keys();
    if (answers.size > MAX_CACHED_URLS && oldest !== undefined) answers.delete(oldest);
    return answer;
  }

  function refreshOnce(url: string): Promise<CachedAnswer<output<S>>> {
    const running = inFlight.get(url);
    if (running !== undefined) return running;
    const started = refresh(url).finally(() => inFlight.delete(url));
    inFlight.set(url, started);
    return started;
  }

  return async (url) => {
    const cached = answers.get(url);
    if (cached !== undefined && isYoungerThan(cached, freshForMs)) {
      return { ...cached, staleBecause: null };
    }
    try {
      return { ...(await refreshOnce(url)), staleBecause: null };
    } catch (error) {
      if (cached === undefined || !isYoungerThan(cached, staleForMs) || !isOutage(error)) {
        throw error;
      }
      return { ...cached, staleBecause: error instanceof Error ? error : new Error(String(error)) };
    }
  };
}
