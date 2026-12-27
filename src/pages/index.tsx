import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { api, ok, queryClient, savedStories, searchResults } from "@/api.ts";
import { formatCount, formatTimeAgo } from "@/lib/format.ts";
import { useNow } from "@/lib/timers.ts";
import { storySearch, type Story } from "@/shared/stories.ts";
import {
  Button,
  EmptyState,
  Field,
  Form,
  Input,
  Link,
  QueryView,
  Skeleton,
  SubmitButton,
  toast,
} from "@/ui/index.ts";

// The search lives in the address, so it survives a reload and the back button.
const addressSchema = z.object({
  q: z.coerce.string().pipe(storySearch.shape.q).optional().catch(undefined),
});

export const Route = createFileRoute("/")({ validateSearch: addressSchema, component: Search });

function Search() {
  const { q } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <>
      <h1 className="text-2xl font-semibold">Search Hacker News</h1>
      <Form schema={storySearch} onSubmit={(search) => void navigate({ search })}>
        <Field name="q" label="Topic">
          <div className="flex gap-2">
            <Input key={q} defaultValue={q} autoFocus className="flex-1" />
            <SubmitButton>Search</SubmitButton>
          </div>
        </Field>
      </Form>
      {q === undefined ? (
        <EmptyState
          title="Find something worth reading"
          description="Search for a topic, then save the stories you want to come back to."
        />
      ) : (
        <Results q={q} />
      )}
    </>
  );
}

function Results({ q }: { readonly q: string }) {
  const results = useQuery(searchResults(q));
  const saved = useQuery(savedStories);
  const now = useNow();
  return (
    <QueryView
      query={results}
      loading={<Skeleton className="h-60" />}
      empty={(stories) =>
        stories.length === 0 && (
          <EmptyState title={`Nothing found for “${q}”`} description="Try fewer words." />
        )
      }
      error="Could not search Hacker News."
    >
      {(stories) => (
        <ul aria-label="Results" className="flex flex-col divide-y divide-border-subtle">
          {stories.map((story) => (
            <Result
              key={story.id}
              story={story}
              now={now}
              isSaved={saved.data?.some(({ id }) => id === story.id) ?? false}
            />
          ))}
        </ul>
      )}
    </QueryView>
  );
}

interface ResultProps {
  readonly story: Story;
  readonly now: number;
  readonly isSaved: boolean;
}

function Result({ story, now, isSaved }: ResultProps) {
  const save = useMutation({
    mutationFn: () =>
      ok(api.stories.$post({ json: { id: story.id, title: story.title, url: story.url } })),
    onSuccess: () => queryClient.invalidateQueries(savedStories),
    onError: () => toast({ title: "Could not save the story. Try again.", type: "error" }),
  });
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <Link href={story.url} tone="plain" className="wrap-anywhere">
          {story.title}
        </Link>
        <p className="text-sm text-content-secondary">
          {formatCount(story.points, "point")} · {formatCount(story.comments, "comment")} ·{" "}
          {formatTimeAgo(story.postedAt, now)}
        </p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        aria-label={`${isSaved ? "Saved" : "Save"}: ${story.title}`}
        disabled={isSaved || save.isPending}
        focusableWhenDisabled
        onClick={() => save.mutate()}
      >
        {isSaved ? "Saved" : "Save"}
      </Button>
    </li>
  );
}
