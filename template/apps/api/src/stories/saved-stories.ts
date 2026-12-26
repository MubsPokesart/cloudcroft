import type { SavedStory, SaveStory } from "@croft/contracts";

export interface SavedStories {
  /** Newest first. */
  readonly list: () => readonly SavedStory[];
  /** Saving the same id again updates it and keeps its place in the list. */
  readonly save: (id: string, story: SaveStory) => SavedStory;
  readonly remove: (id: string) => void;
}

/** Keeps saved stories in memory: every visitor shares one list and a restart clears it. */
export function createSavedStories(): SavedStories {
  const stories = new Map<string, SavedStory>();
  return {
    list: () => [...stories.values()].toReversed(),
    save: (id, story) => {
      const savedAt = stories.get(id)?.savedAt ?? new Date().toISOString();
      const saved = { ...story, id, savedAt };
      stories.set(id, saved);
      return saved;
    },
    remove: (id) => {
      stories.delete(id);
    },
  };
}
