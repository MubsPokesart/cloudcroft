import { savedStorySchema, type SavedStory, type SaveStory } from "@croft/contracts";
import { createSavedSetting } from "@croft/core/react";
import { z } from "zod/mini";
import { createStorySearch, type StoryResults } from "./hacker-news.ts";

export type { Story } from "./hacker-news.ts";

export interface StoriesApi {
  readonly search: (query: string, signal: AbortSignal) => Promise<StoryResults>;
  readonly listSaved: (signal: AbortSignal) => Promise<readonly SavedStory[]>;
  /** Saving the same id again updates it. */
  readonly save: (id: string, story: SaveStory) => Promise<SavedStory>;
  readonly remove: (id: string) => Promise<void>;
}

const searchStories = createStorySearch("https://hn.algolia.com/api/v1");

const savedStories = createSavedSetting({
  key: "saved-stories",
  schema: z.array(savedStorySchema),
  fallback: [],
});

/** Keeps the old list and rejects when the browser refuses, so the page never claims a lost save. */
function store(stories: SavedStory[]): Promise<void> {
  const before = savedStories.read();
  if (savedStories.write(stories)) return Promise.resolve();
  savedStories.write(before);
  return Promise.reject(new Error("The browser refused to store the saved stories."));
}

/** Reads Hacker News from the browser and keeps saved stories in this browser, newest first. */
export const storiesApi: StoriesApi = {
  search: (query) => searchStories(query),
  listSaved: () => Promise.resolve(savedStories.read()),
  save: async (id, story) => {
    const stories = savedStories.read();
    const existing = stories.find((saved) => saved.id === id);
    const next = { ...story, id, savedAt: existing?.savedAt ?? new Date().toISOString() };
    await store(
      existing === undefined
        ? [next, ...stories]
        : stories.map((saved) => (saved.id === id ? next : saved)),
    );
    return next;
  },
  remove: (id) => store(savedStories.read().filter((saved) => saved.id !== id)),
};
