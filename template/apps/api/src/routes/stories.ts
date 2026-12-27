import { storySearchSchema } from "@croft/contracts";
import { createLogger } from "@croft/core/logger";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { SearchStories } from "../stories/hacker-news.ts";

const logger = createLogger("api");

export function createStoriesRoute(searchStories: SearchStories) {
  return new Hono().get("/", zValidator("query", storySearchSchema), async (c) => {
    try {
      return c.json(await searchStories(c.req.valid("query").q));
    } catch (error) {
      logger.error("Hacker News search failed", { message: String(error) });
      return c.json({ error: "Hacker News did not answer." }, 502);
    }
  });
}
