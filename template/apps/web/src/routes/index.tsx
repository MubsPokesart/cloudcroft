import { storySearchSchema } from "@croft/contracts";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/mini";
import { StorySearch } from "../features/stories/index.ts";

// The router reads a hand-typed `?q=2024` as a number and `?q=true` as a boolean.
const typedText = z.pipe(z.union([z.string(), z.number(), z.boolean()]), z.transform(String));

// `z.catch`, because a hand-edited URL must not break the page.
const searchSchema = z.object({
  q: z.catch(z.optional(z.pipe(typedText, storySearchSchema.shape.q)), undefined),
});

export const Route = createFileRoute("/")({ validateSearch: searchSchema, component: HomePage });

function HomePage() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return <StorySearch query={q} onSearch={(next) => void navigate({ search: { q: next } })} />;
}
