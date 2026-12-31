import { QueryClient, queryOptions } from "@tanstack/react-query";
import { hc, parseResponse } from "hono/client";
import type { Api } from "./server/api.ts";

/** The server's routes, typed. `await ok(api.stories.$get())` gives the data, or throws. */
export const { api } = hc<Api>(location.origin);
export const ok = parseResponse;

export const queryClient = new QueryClient({
  // The default waits for a connection without a word. This fails, so the page can say so.
  defaultOptions: {
    queries: { networkMode: "always", retry: 1 },
    mutations: { networkMode: "always" },
  },
});

/** Everything the pages read. After a change, call `queryClient.invalidateQueries(savedStories)`. */
export const savedStories = queryOptions({
  queryKey: ["stories", "saved"],
  queryFn: ({ signal }) => ok(api.stories.$get({}, { init: { signal } })),
});

export const searchResults = (q: string) =>
  queryOptions({
    queryKey: ["stories", "search", q],
    queryFn: ({ signal }) => ok(api.stories.search.$get({ query: { q } }, { init: { signal } })),
    staleTime: 60_000,
  });
