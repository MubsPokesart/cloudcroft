import { createLogger } from "@croft/core/logger";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { HTTPException } from "hono/http-exception";
import { env } from "./env.ts";
import { createRoutes } from "./index.ts";
import { createStorySearch } from "./stories/hacker-news.ts";
import { createSavedStories } from "./stories/saved-stories.ts";

const logger = createLogger("api", { minLevel: env.LOG_LEVEL });

const routes = createRoutes({
  searchStories: createStorySearch(env.HN_API_URL),
  savedStories: createSavedStories(),
});

const app = new Hono()
  .use("/api/*", cors({ origin: env.WEB_ORIGIN }))
  .route("/", routes)
  .onError((error, c) => {
    if (error instanceof HTTPException) {
      return error.getResponse();
    }
    logger.error("Unhandled request error", { path: c.req.path, message: error.message });
    return c.json({ error: "Internal Server Error" }, 500);
  });

const server = Bun.serve({ port: env.PORT, fetch: app.fetch });

logger.info("API listening", { url: server.url.href });
