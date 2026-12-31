import { z } from "zod";
import { longText, shortText, webUrl } from "./fields.ts";

export const storyId = z.string().regex(/^\d{1,12}$/u, "Unknown story.");

export const storySearch = z.object({ q: shortText("Search", 100) });

/** What is sent to save a story. */
export const newStory = z.object({ id: storyId, title: z.string().min(1), url: webUrl });

export const storyNote = z.object({ note: longText("Note", 500) });

export const savedStory = newStory.extend({ ...storyNote.shape, savedAt: z.iso.datetime() });
export type SavedStory = z.output<typeof savedStory>;

/** A search result. */
export interface Story {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly points: number;
  readonly comments: number;
  readonly postedAt: string;
}
