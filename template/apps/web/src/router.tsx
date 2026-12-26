import type { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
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
    defaultPreload: "intent",
    scrollRestoration: true,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
