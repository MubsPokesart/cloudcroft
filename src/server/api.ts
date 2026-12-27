import { Hono } from "hono";
import type { DatabaseSync } from "node:sqlite";
import { stories } from "./stories.ts";

/** Everything under /api. Keep it one chain of `.route` calls: the page gets its types from it. */
export function createApi(database: DatabaseSync) {
  return new Hono().route("/api/stories", stories(database));
}

export type Api = ReturnType<typeof createApi>;
