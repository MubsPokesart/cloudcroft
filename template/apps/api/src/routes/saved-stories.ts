import { saveStorySchema, storyParamsSchema } from "@croft/contracts";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import type { SavedStories } from "../stories/saved-stories.ts";

const params = zValidator("param", storyParamsSchema);

export function createSavedStoriesRoute(savedStories: SavedStories) {
  return new Hono()
    .get("/", (c) => c.json(savedStories.list()))
    .put("/:id", params, zValidator("json", saveStorySchema), (c) =>
      c.json(savedStories.save(c.req.valid("param").id, c.req.valid("json"))),
    )
    .delete("/:id", params, (c) => {
      savedStories.remove(c.req.valid("param").id);
      return c.body(null, 204);
    });
}
