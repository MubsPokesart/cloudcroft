import type { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import type { DevRegistry } from "./routes/dev-registry.ts";
import { indexRoute } from "./routes/index.tsx";
import { rootRoute } from "./routes/root.tsx";

const routeTree = rootRoute.addChildren([indexRoute]);

export function createAppRouter(queryClient: QueryClient, dev: DevRegistry) {
  // Dev routes join the same tree at runtime but stay out of the typed tree, so typed `to` only
  // accepts production paths.
  if (dev.routes.length > 0) {
    rootRoute.addChildren([indexRoute, ...dev.routes]);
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
