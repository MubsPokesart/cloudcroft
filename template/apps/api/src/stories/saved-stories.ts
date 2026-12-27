import type { SavedStory } from "@croft/contracts";
import type { SavedStories } from "../routes/saved-stories.ts";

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
