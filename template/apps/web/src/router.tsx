import type { QueryClient } from "@tanstack/react-query";
import { createRouter, parseSearchWith, stringifySearchWith } from "@tanstack/react-router";
import type { DevRegistry } from "./dev-types.ts";
import { routeTree } from "./routeTree.gen.ts";

export function createAppRouter(queryClient: QueryClient, dev: DevRegistry) {
  // Dev routes join the same tree at runtime but stay out of the typed tree, so typed `to` only
  // accepts production paths.
  if (dev.routes.length > 0) {
    routeTree.addChildren([...Object.values({ ...routeTree.children }), ...dev.routes]);
  }
  return createRouter({
    routeTree,
    context: { queryClient, devLinks: dev.links },
    // Keeps text as typed. By default `?q=1.00` is read as JSON and becomes `1`.
    parseSearch: parseSearchWith((text) => text),
    stringifySearch: stringifySearchWith(JSON.stringify),
    defaultPreload: "intent",
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
