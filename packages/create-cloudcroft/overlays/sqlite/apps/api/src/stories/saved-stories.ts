import { savedStorySchema } from "@croft/contracts";
import { assertBoundary } from "@croft/core/schema";
import type { DatabaseSync } from "node:sqlite";
import { z } from "zod";
import type { SavedStories } from "../routes/saved-stories.ts";

const COLUMNS = "id, title, note, url, saved_at AS savedAt";

/** Keeps saved stories in SQLite: every visitor shares one list. */
export function createSavedStories(database: DatabaseSync): SavedStories {
  const list = database.prepare(
    `SELECT ${COLUMNS} FROM saved_stories ORDER BY saved_at DESC, rowid DESC`,
  );
  const save = database.prepare(
    `INSERT INTO saved_stories (id, title, note, url, saved_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (id) DO UPDATE SET title = excluded.title, note = excluded.note, url = excluded.url
    RETURNING ${COLUMNS}`,
  );
  const remove = database.prepare("DELETE FROM saved_stories WHERE id = ?");
  return {
    list: () => assertBoundary("saved_stories rows", z.array(savedStorySchema), list.all()),
    // `all`, because `get` in Node returns the row even when the commit fails.
    save: (id, { title, note, url }) =>
      assertBoundary(
        "saved_stories row",
        savedStorySchema,
        save.all(id, title, note, url, new Date().toISOString())[0],
      ),
    remove: (id) => {
      remove.run(id);
    },
  };
}
