import type { Prototype, PrototypeModule } from "./types.ts";

const modules = import.meta.glob<PrototypeModule>("./*/index.tsx");

export function listPrototypeSlugs(): string[] {
  return Object.keys(modules)
    .map((path) => path.split("/")[1] ?? "")
    .filter((slug) => slug !== "")
    .toSorted();
}

/**
 * Loads `src/dev/prototypes/<slug>/index.tsx`. Returns `null` for unknown slugs.
 */
export async function loadPrototype(slug: string): Promise<Prototype | null> {
  const load = modules[`./${slug}/index.tsx`];
  if (load === undefined) {
    return null;
  }
  const loaded = await load();
  return loaded.prototype;
}
