import { createRoute, type AnyRoute } from "@tanstack/react-router";
import type { DevRegistry } from "../routes/dev-registry.ts";
import { PrototypePage } from "./prototypes/page.tsx";
import { loadPrototype } from "./prototypes/registry.ts";
import { ShowcasePage } from "./showcase/page.tsx";

export function createDevRegistry(parent: AnyRoute): DevRegistry {
  const showcaseRoute = createRoute({
    getParentRoute: () => parent,
    path: "/showcase",
    component: ShowcasePage,
  });

  const prototypeRoute = createRoute({
    getParentRoute: () => parent,
    path: "/prototypes/$slug",
    loader: ({ params }) => loadPrototype(params.slug),
    component: function PrototypeRoute() {
      const { slug } = prototypeRoute.useParams();
      const prototype = prototypeRoute.useLoaderData();
      return <PrototypePage key={slug} slug={slug} prototype={prototype} />;
    },
  });

  return {
    routes: [showcaseRoute, prototypeRoute],
    links: [
      { href: "/showcase", label: "Showcase" },
      { href: "/prototypes/demo", label: "Prototypes" },
    ],
  };
}
