import { QueryClient, useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";

/** Asks again when the connection dropped (`TypeError`), never when the API answered or timed out. */
function shouldRetry(failureCount: number, error: Error): boolean {
  return failureCount === 0 && error instanceof TypeError;
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        // The default waits for a connection without a word. This fails, so the page can say so.
        networkMode: "always",
        refetchOnReconnect: true,
      },
    },
  });
}

export interface ApiQueryOptions<T> {
  readonly queryKey: QueryKey;
  readonly queryFn: (signal: AbortSignal) => Promise<T>;
  readonly enabled?: boolean;
  /** Reads again when the reader comes back to the tab, for data that changes elsewhere. */
  readonly refetchOnFocus?: boolean;
}

/**
 * The approved way to read server data in components. Cancels in-flight requests on unmount.
 */
export function useApiQuery<T>({
  queryKey,
  queryFn,
  enabled = true,
  refetchOnFocus = false,
}: ApiQueryOptions<T>): UseQueryResult<T> {
  return useQuery({
    queryKey,
    queryFn: ({ signal }) => queryFn(signal),
    enabled,
    refetchOnWindowFocus: refetchOnFocus && "always",
  });
}
