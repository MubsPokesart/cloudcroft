import { storyParamsSchema, webUrl } from "@croft/contracts";
import { createOutsideSource } from "@croft/core/http";
import { createLogger } from "@croft/core/logger";
import { z } from "zod/mini";

const FIELDS = "objectID,title,url,points,num_comments,created_at";
const FIVE_MINUTES_MS = 300_000;

const searchResponseSchema = z.object({
  hits: z.array(
    z.object({
      objectID: storyParamsSchema.shape.id,
      title: z.string(),
      // Text posts such as "Ask HN" have no link of their own.
      url: z.nullish(z.string()),
      points: z.nullable(z.number()),
      num_comments: z.nullable(z.number()),
      created_at: z.iso.datetime(),
    }),
  ),
});

type Hit = z.output<typeof searchResponseSchema>["hits"][number];

export interface Story {
  readonly id: string;
  readonly title: string;
  readonly url: string;
  readonly points: number;
  readonly commentCount: number;
  readonly postedAt: string;
}

export interface StoryResults {
  readonly stories: readonly Story[];
  readonly fetchedAt: string;
  /** Hacker News did not answer, so these are the results from `fetchedAt`. */
  readonly isStale: boolean;
}

export type SearchStories = (query: string) => Promise<StoryResults>;

function toStory(hit: Hit): Story {
  const link = webUrl.safeParse(hit.url);
  return {
    id: hit.objectID,
    title: hit.title,
    url: link.success ? link.data : `https://news.ycombinator.com/item?id=${hit.objectID}`,
    points: hit.points ?? 0,
    commentCount: hit.num_comments ?? 0,
    postedAt: hit.created_at,
  };
}

const logger = createLogger("hacker-news");

/** Searches Hacker News stories. `baseUrl` lets the Playwright journeys use a local stand-in. */
export function createStorySearch(baseUrl: string): SearchStories {
  const read = createOutsideSource({
    schema: searchResponseSchema,
    freshForMs: FIVE_MINUTES_MS,
    timeoutMs: 6000,
  });
  return async (query) => {
    const params = new URLSearchParams({
      query,
      tags: "story",
      hitsPerPage: "20",
      attributesToRetrieve: FIELDS,
      attributesToHighlight: "[]",
    });
    const { data, fetchedAt, staleBecause } = await read(`${baseUrl}/search?${params.toString()}`);
    if (staleBecause !== null) {
      logger.warn("Serving earlier results", { query, reason: staleBecause.message });
    }
    return {
      stories: data.hits.map(toStory),
      fetchedAt: fetchedAt.toISOString(),
      isStale: staleBecause !== null,
    };
  };
}
