import { QueryClient, useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";
import { parseResponse } from "hono/client";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
  });
}

/**
 * Awaits a typed `apiClient` call and returns its success body, typed from the API's 2xx responses.
 * Non-2xx responses reject with Hono's `DetailedError` (exposes `statusCode` and `detail`).
 */
export const readOk = parseResponse;

export interface ApiQueryOptions<T> {
  readonly queryKey: QueryKey;
  readonly queryFn: (signal: AbortSignal) => Promise<T>;
  readonly enabled?: boolean;
}

/**
 * The approved way to read server data in components. Cancels in-flight requests on unmount.
 */
export function useApiQuery<T>({
  queryKey,
  queryFn,
  enabled = true,
}: ApiQueryOptions<T>): UseQueryResult<T> {
  return useQuery({ queryKey, queryFn: ({ signal }) => queryFn(signal), enabled });
}
