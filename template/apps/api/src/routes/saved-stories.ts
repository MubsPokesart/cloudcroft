import {
  saveStorySchema,
  storyParamsSchema,
  type SavedStory,
  type SaveStory,
} from "@croft/contracts";
import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";

export interface SavedStories {
  /** Newest first. */
  readonly list: () => readonly SavedStory[];
  /** Saving the same id again updates it and keeps its place in the list. */
  readonly save: (id: string, story: SaveStory) => SavedStory;
  readonly remove: (id: string) => void;
}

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
