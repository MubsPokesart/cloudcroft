import { z } from "zod/mini";
import { longText, shortText, webUrl } from "./blocks.ts";

const storyId = z.string().check(z.regex(/^\d{1,12}$/u, "Unknown story."));

export const storySearchSchema = z.object({ q: shortText("Search", 100) });

export const storyParamsSchema = z.object({ id: storyId });

/** What the reader types when saving a story. */
export const storyNoteSchema = z.object({
  title: shortText("Title"),
  note: longText("Note", 500),
});
export type StoryNote = z.output<typeof storyNoteSchema>;

export const saveStorySchema = z.extend(storyNoteSchema, { url: webUrl });
export type SaveStory = z.output<typeof saveStorySchema>;

export const savedStorySchema = z.extend(saveStorySchema, {
  id: storyId,
  savedAt: z.iso.datetime("Expected an ISO date and time."),
});
export type SavedStory = z.output<typeof savedStorySchema>;
