import type { SavedStory, SaveStory } from "@croft/contracts";
import { apiClient, readOk, type StoryResults } from "../../api/client.ts";

export type Story = StoryResults["stories"][number];

export interface StoriesApi {
  readonly search: (query: string, signal: AbortSignal) => Promise<StoryResults>;
  readonly listSaved: (signal: AbortSignal) => Promise<readonly SavedStory[]>;
  /** Saving the same id again updates it. */
  readonly save: (id: string, story: SaveStory) => Promise<SavedStory>;
  readonly remove: (id: string) => Promise<void>;
}

export const storiesApi: StoriesApi = {
  search: (q, signal) => readOk(apiClient.api.stories.$get({ query: { q } }, { init: { signal } })),
  listSaved: (signal) => readOk(apiClient.api["saved-stories"].$get({}, { init: { signal } })),
  save: (id, story) =>
    readOk(apiClient.api["saved-stories"][":id"].$put({ param: { id }, json: story })),
  remove: async (id) => {
    await readOk(apiClient.api["saved-stories"][":id"].$delete({ param: { id } }));
  },
};
