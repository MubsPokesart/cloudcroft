import type { QueryClient } from "@tanstack/react-query";
import { useApiQuery } from "../../api/query.ts";
import type { StoriesApi } from "./api.ts";

const SAVED_KEY = ["stories", "saved"] as const;

export function useSavedStories(api: StoriesApi) {
  return useApiQuery({ queryKey: SAVED_KEY, queryFn: (signal) => api.listSaved(signal) });
}

export function refreshSavedStories(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: SAVED_KEY });
}
