import { savedStorySchema, type SavedStory, type SaveStory } from "@croft/contracts";
import { createLogger } from "@croft/core/logger";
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

const logger = createLogger("stories");

const searchStories = createStorySearch("https://hn.algolia.com/api/v1");

/** Counts an entry it cannot read as missing, so saving that story again replaces it. */
function read(key: string): SavedStory | undefined {
  const text = localStorage.getItem(key);
  if (text === null) return undefined;
  const story = parseJson(`localStorage["${key}"]`, savedStorySchema, text);
  if (story.ok && PREFIX + story.value.id === key) return story.value;
  logger.warn("Ignored a saved story it cannot read", { key });
  return undefined;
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
      .map(read)
      .filter((story) => story !== undefined)
      .toSorted((a, b) => b.savedAt.localeCompare(a.savedAt)),
  save: async (id, story) => {
    const key = PREFIX + id;
    const savedAt = read(key)?.savedAt ?? new Date().toISOString();
    // A story that `read` cannot read back would be missing from the list.
    const saved = assertBoundary("saved story", savedStorySchema, { ...story, id, savedAt });
    localStorage.setItem(key, JSON.stringify(saved));
    return saved;
  },
  remove: async (id) => localStorage.removeItem(PREFIX + id),
};
