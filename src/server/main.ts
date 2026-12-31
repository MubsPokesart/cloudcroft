import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import api from "./app.ts";
import { env } from "./env.ts";

const app = new Hono()
  .route("/", api)
  .use(serveStatic({ root: "dist" }))
  // Any other address is a page. A missing file or API path stays a 404.
  .get("*", async (c, next) =>
    /^\/(?:api|assets)\//u.test(c.req.path)
      ? c.notFound()
      : serveStatic({ path: "dist/index.html" })(c, next),
  );

/** `bun run start`: the API and the built pages on one port. */
export default {
  port: env.PORT,
  fetch: app.fetch,
  // Seconds. Bun drops a quiet request after 10, just as `fetchJson` gives up on a slow site.
  idleTimeout: 60,
};
