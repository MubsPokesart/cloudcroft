import type { $ZodType, output } from "zod/v4/core";
import { BoundaryError } from "../schema/boundary.ts";
import { sleep } from "../timers/timers.ts";
import { DEFAULT_TIMEOUT_MS, HttpError, requestJson } from "./request.ts";

const DAY_MS = 86_400_000;
const RETRY_DELAYS_MS = [250, 1000] as const;
const PAUSE_AFTER_FAILURE_MS = 30_000;
const MAX_CACHED_URLS = 100;

export interface OutsideSourceOptions<S extends $ZodType> {
  readonly schema: S;
  /** An answer younger than this is served without calling the outside API. */
  readonly freshForMs: number;
  /**
   * An answer younger than this stands in when the outside API fails, which is then left alone for
   * 30 seconds. One day by default. Without one, every read asks the API again. A 403 counts as a
   * failure, because GitHub and others send it for "too many requests"; a refused key looks the same.
   */
  readonly staleForMs?: number;
  /** Total time for one read, retries included. */
  readonly timeoutMs?: number;
  /** API keys belong here: errors quote the URL. */
  readonly headers?: Readonly<Record<string, string>>;
}

export interface OutsideData<T> {
  /** Shared with every reader until it is refreshed, so copy it before changing it. */
  readonly data: T;
  readonly fetchedAt: Date;
  /** Why an older answer was served, or `null` when the answer is current. Log it. */
  readonly staleBecause: Error | null;
}

interface CachedAnswer<T> extends OutsideData<T> {
  readonly servedUntil: number;
}

function isWorthRetrying(error: unknown): boolean {
  if (error instanceof HttpError) return error.status === 408 || error.status >= 500;
  return !(error instanceof BoundaryError);
}

const RATE_LIMITED = new Set([403, 429]);

/** Any other 4xx is a definite answer about our own request, so the old one no longer counts. */
function isOutage(error: unknown): boolean {
  return !(error instanceof HttpError) || RATE_LIMITED.has(error.status) || isWorthRetrying(error);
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

  async function fetchAnswer(url: string): Promise<CachedAnswer<output<S>>> {
    const data = await request(url);
    const fetchedAt = new Date();
    return { data, fetchedAt, staleBecause: null, servedUntil: fetchedAt.getTime() + freshForMs };
  }

  /** The last good answer, marked stale. Rethrows when there is none that may stand in. */
  function standIn(url: string, error: unknown): CachedAnswer<output<S>> {
    if (!isOutage(error)) answers.delete(url);
    const last = answers.get(url);
    const usableUntil = last === undefined ? 0 : last.fetchedAt.getTime() + staleForMs;
    if (last === undefined || Date.now() >= usableUntil) throw error;
    return {
      ...last,
      staleBecause: error instanceof Error ? error : new Error(String(error)),
      servedUntil: Math.min(usableUntil, Date.now() + PAUSE_AFTER_FAILURE_MS),
    };
  }

  async function refresh(url: string): Promise<CachedAnswer<output<S>>> {
    const answer = await fetchAnswer(url).catch((error: unknown) => standIn(url, error));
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
    const usable = cached !== undefined && Date.now() < cached.servedUntil;
    const { data, fetchedAt, staleBecause } = usable ? cached : await refreshOnce(url);
    return { data, fetchedAt: new Date(fetchedAt), staleBecause };
  };
}
