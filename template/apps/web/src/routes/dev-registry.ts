import type { AnyRoute } from "@tanstack/react-router";
import { isDev } from "../env.ts";
import type { DevRegistry } from "./dev-types.ts";

const EMPTY_REGISTRY: DevRegistry = { routes: [], links: [] };

/**
 * The only production module allowed to import `src/dev/**`. Production builds resolve `isDev`
 * to `false`, so the dynamic import and every dev page are dropped from the bundle.
 */
export async function loadDevRegistry(parent: AnyRoute): Promise<DevRegistry> {
  if (!isDev) {
    return EMPTY_REGISTRY;
  }
  const { createDevRegistry } = await import("../dev/routes.tsx");
  return createDevRegistry(parent);
}
