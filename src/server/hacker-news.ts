import { z } from "zod";
import { fetchJson } from "@/lib/fetch-json.ts";
import { storyId, type Story } from "@/shared/stories.ts";
import { webUrl } from "@/shared/fields.ts";
import { env } from "./env.ts";

const answer = z.object({
  hits: z.array(
    z.object({
      objectID: storyId,
      title: z.string(),
      // Text posts such as "Ask HN" have no link of their own.
      url: z.string().nullish(),
      points: z.number().nullable(),
      num_comments: z.number().nullable(),
      created_at: z.iso.datetime(),
    }),
  ),
});

export async function searchHackerNews(query: string): Promise<Story[]> {
  const params = new URLSearchParams({ query, tags: "story", hitsPerPage: "20" });
  const { hits } = await fetchJson(`${env.HN_API_URL}/search?${params}`, answer);
  return hits.map((hit) => ({
    id: hit.objectID,
    title: hit.title,
    url: webUrl.safeParse(hit.url).data ?? `https://news.ycombinator.com/item?id=${hit.objectID}`,
    points: hit.points ?? 0,
    comments: hit.num_comments ?? 0,
    postedAt: hit.created_at,
  }));
}
