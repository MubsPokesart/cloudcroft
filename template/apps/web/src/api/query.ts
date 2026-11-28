import { QueryClient, useQuery, type QueryKey, type UseQueryResult } from "@tanstack/react-query";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
    },
  });
}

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
