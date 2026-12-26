import { savedStorySchema, type SavedStory, type SaveStory } from "@croft/contracts";
import { assertBoundary, parseJson } from "@croft/core/schema";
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

const KEY = "saved-stories";
const savedStoriesSchema = z.array(savedStorySchema);

const searchStories = createStorySearch("https://hn.algolia.com/api/v1");

/** Throws on a list it cannot read. Treating that list as empty would let the next save erase it. */
function read(): SavedStory[] {
  const text = localStorage.getItem(KEY);
  if (text === null) return [];
  const stories = parseJson(`localStorage["${KEY}"]`, savedStoriesSchema, text);
  if (!stories.ok) throw stories.error;
  return stories.value;
}

function write(stories: readonly SavedStory[]): void {
  localStorage.setItem(KEY, JSON.stringify(stories));
}

/**
 * Reads Hacker News from the browser and keeps saved stories in this browser, newest first. Rejects
 * when the browser blocks storage or is out of room, so the page never claims a save it lost.
 */
export const storiesApi: StoriesApi = {
  search: (query) => searchStories(query),
  listSaved: async () => read(),
  save: async (id, story) => {
    const stories = read();
    const existing = stories.find((saved) => saved.id === id);
    const savedAt = existing?.savedAt ?? new Date().toISOString();
    // One story that `read` cannot read back would lock the whole list.
    const next = assertBoundary("saved story", savedStorySchema, { ...story, id, savedAt });
    write(
      existing === undefined
        ? [next, ...stories]
        : stories.map((saved) => (saved.id === id ? next : saved)),
    );
    return next;
  },
  remove: async (id) => write(read().filter((saved) => saved.id !== id)),
};
