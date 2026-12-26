import type { SavedStory } from "@croft/contracts";
import type { QueryClient, UseQueryResult } from "@tanstack/react-query";
import { useApiQuery } from "../../api/query.ts";
import type { StoriesApi } from "./api.ts";

const SAVED_KEY = ["stories", "saved"] as const;

export function useSavedStories(api: StoriesApi) {
  return useApiQuery({ queryKey: SAVED_KEY, queryFn: (signal) => api.listSaved(signal) });
}

/** Hold changes back until this is true: the list on screen may be old, or about to be replaced. */
export function isUpToDate({ isSuccess, isFetching }: UseQueryResult): boolean {
  return isSuccess && !isFetching;
}

/**
 * Reads the list again before a change starts, because another tab may have changed it since.
 * `undefined` means the read failed, which the page then shows.
 */
export async function readSavedStories({
  refetch,
}: UseQueryResult<readonly SavedStory[]>): Promise<readonly SavedStory[] | undefined> {
  const { isSuccess, data } = await refetch({ cancelRefetch: false });
  return isSuccess ? data : undefined;
}

/** Shows a change that went through, then reads the list again. A failed read keeps the change. */
export function updateSavedStories(
  queryClient: QueryClient,
  change: (stories: readonly SavedStory[]) => readonly SavedStory[],
): void {
  queryClient.setQueryData<readonly SavedStory[]>(
    SAVED_KEY,
    (stories) => stories && change(stories),
  );
  void queryClient.invalidateQueries({ queryKey: SAVED_KEY });
}
