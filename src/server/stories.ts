import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import { check } from "@/lib/check.ts";
import { newStory, savedStory, storyId, storyNote, storySearch } from "@/shared/stories.ts";
import { searchHackerNews } from "./hacker-news.ts";

const params = zValidator("param", z.object({ id: storyId }));

export function stories(database: DatabaseSync) {
  const list = database.prepare(
    "SELECT id, title, url, note, saved_at AS savedAt FROM stories ORDER BY saved_at DESC, rowid DESC",
  );
  // Saving twice keeps the first copy, so it can never wipe a note.
  const save = database.prepare(
    "INSERT INTO stories (id, title, url, saved_at) VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING",
  );
  const setNote = database.prepare("UPDATE stories SET note = ? WHERE id = ?");
  const remove = database.prepare("DELETE FROM stories WHERE id = ?");

  return new Hono()
    .get("/search", zValidator("query", storySearch), async (c) => {
      const found = await searchHackerNews(c.req.valid("query").q).catch((error: unknown) => {
        console.error(error);
        throw new HTTPException(502, { message: "Hacker News did not answer." });
      });
      return c.json(found);
    })
    .get("/", (c) => c.json(check("stories rows", z.array(savedStory), list.all())))
    .post("/", zValidator("json", newStory), (c) => {
      const { id, title, url } = c.req.valid("json");
      save.run(id, title, url, new Date().toISOString());
      return c.body(null, 204);
    })
    .patch("/:id", params, zValidator("json", storyNote), (c) => {
      const { changes } = setNote.run(c.req.valid("json").note, c.req.valid("param").id);
      return c.body(null, changes === 0 ? 404 : 204);
    })
    .delete("/:id", params, (c) => {
      remove.run(c.req.valid("param").id);
      return c.body(null, 204);
    });
}
