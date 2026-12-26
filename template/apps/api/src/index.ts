import { Hono } from "hono";
import { health } from "./routes/health.ts";
import { createSavedStoriesRoute } from "./routes/saved-stories.ts";
import { createStoriesRoute } from "./routes/stories.ts";
import type { SearchStories } from "./stories/hacker-news.ts";
import type { SavedStories } from "./stories/saved-stories.ts";

export interface Services {
  readonly searchStories: SearchStories;
  readonly savedStories: SavedStories;
}

export function createRoutes({ searchStories, savedStories }: Services) {
  return new Hono()
    .route("/api/health", health)
    .route("/api/stories", createStoriesRoute(searchStories))
    .route("/api/saved-stories", createSavedStoriesRoute(savedStories));
}

export type AppType = ReturnType<typeof createRoutes>;
export type { StoryResults } from "./stories/hacker-news.ts";
