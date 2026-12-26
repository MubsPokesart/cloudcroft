import { savedStorySchema, type SavedStory, type SaveStory } from "@croft/contracts";
import { assertBoundary, parseJson } from "@croft/core/schema";
import { createStorySearch, type StoryResults } from "./hacker-news.ts";

export type { Story } from "./hacker-news.ts";

export interface StoriesApi {
  readonly search: (query: string, signal: AbortSignal) => Promise<StoryResults>;
  readonly listSaved: (signal: AbortSignal) => Promise<readonly SavedStory[]>;
  /** Saving the same id again updates it. */
  readonly save: (id: string, story: SaveStory) => Promise<SavedStory>;
  readonly remove: (id: string) => Promise<void>;
}

// One entry per story, so two tabs saving at the same moment cannot undo each other.
const PREFIX = "saved-story:";

const searchStories = createStorySearch("https://hn.algolia.com/api/v1");

/** Throws on a story it cannot read. Treating it as missing would let the next save erase it. */
function read(key: string): SavedStory | undefined {
  const text = localStorage.getItem(key);
  if (text === null) return undefined;
  const story = parseJson(`localStorage["${key}"]`, savedStorySchema, text);
  if (!story.ok) throw story.error;
  if (PREFIX + story.value.id !== key) throw new Error(`Another story is stored under "${key}".`);
  return story.value;
}

/**
 * Reads Hacker News from the browser and keeps saved stories in this browser, newest first. Rejects
 * when the browser blocks storage or is out of room, so the page never claims a save it lost.
 */
export const storiesApi: StoriesApi = {
  search: (query) => searchStories(query),
  listSaved: async () =>
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .flatMap((key) => read(key) ?? [])
      .toSorted((a, b) => b.savedAt.localeCompare(a.savedAt)),
  save: async (id, story) => {
    const key = PREFIX + id;
    const savedAt = read(key)?.savedAt ?? new Date().toISOString();
    // One story that `read` cannot read back would lock the whole list.
    const saved = assertBoundary("saved story", savedStorySchema, { ...story, id, savedAt });
    localStorage.setItem(key, JSON.stringify(saved));
    return saved;
  },
  remove: async (id) => localStorage.removeItem(PREFIX + id),
};
