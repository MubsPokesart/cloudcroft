import { storySearchSchema, type SavedStory } from "@croft/contracts";
import { formatNumber, formatTimeAgo } from "@croft/core/format";
import { Button, EmptyState, Field, Form, Input, Skeleton, SubmitButton } from "@croft/ui";
import { useRef, useState } from "react";
import { QueryError, QueryView } from "../../api/query-view.tsx";
import { useApiQuery } from "../../api/query.ts";
import { storiesApi, type StoriesApi, type Story } from "./api.ts";
import { isUpToDate, readSavedStories, useSavedStories } from "./queries.ts";
import { SaveStoryDialog } from "./save-story-dialog.tsx";
import { NewTabSwitch, StoryLink } from "./story-link.tsx";

const SKELETON_ROWS = ["first", "second", "third"] as const;

export interface StorySearchProps {
  /** The search in the URL; `undefined` before the first one. */
  readonly query: string | undefined;
  readonly onSearch: (query: string) => void;
  readonly api?: StoriesApi;
}

export function StorySearch({ query, onSearch, api = storiesApi }: StorySearchProps) {
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10">
      <h1 className="text-2xl font-semibold">Search Hacker News</h1>
      <SearchForm query={query} onSearch={onSearch} />
      <NewTabSwitch />
      {query === undefined ? (
        <EmptyState
          title="Find something worth reading"
          description="Search for a topic, then save the stories you want to come back to."
        />
      ) : (
        <Results query={query} api={api} />
      )}
    </section>
  );
}

function SearchForm({ query, onSearch }: Pick<StorySearchProps, "query" | "onSearch">) {
  const [text, setText] = useState(query ?? "");
  const [shownQuery, setShownQuery] = useState(query);
  // Follow the back and forward buttons without remounting, which would drop keyboard focus.
  if (query !== shownQuery) {
    setShownQuery(query);
    setText(query ?? "");
  }
  return (
    <Form schema={storySearchSchema} onSubmit={({ q }) => onSearch(q)}>
      <Field name="q" label="Topic">
        <div className="flex gap-2">
          <Input value={text} onValueChange={(value) => setText(value)} className="flex-1" />
          <SubmitButton>Search</SubmitButton>
        </div>
      </Field>
    </Form>
  );
}

function Results({ query, api }: { readonly query: string; readonly api: StoriesApi }) {
  const [dialog, setDialog] = useState<{ story: Story | SavedStory; open: boolean } | null>(null);
  const results = useApiQuery({
    queryKey: ["stories", "search", query],
    queryFn: (signal) => api.search(query, signal),
  });
  const savedStories = useSavedStories(api);
  const region = useRef<HTMLDivElement>(null);

  const openDialog = async (story: Story): Promise<void> => {
    const stories = await readSavedStories(savedStories);
    if (stories === undefined) return;
    setDialog({ story: stories.find(({ id }) => id === story.id) ?? story, open: true });
  };

  return (
    <div ref={region} tabIndex={-1} className="flex flex-col gap-6 outline-none">
      <QueryError query={savedStories} focusOnRetry={region}>
        Could not load your saved stories, so saving is off for now.
      </QueryError>
      {results.data?.isStale ? (
        <p className="text-sm text-content-secondary">
          Hacker News is not answering. These results are from{" "}
          {formatTimeAgo(results.data.fetchedAt)}.
        </p>
      ) : null}
      <QueryView
        query={results}
        loading={SKELETON_ROWS.map((row) => (
          <Skeleton key={row} className="h-14" />
        ))}
        renderEmpty={({ stories }) =>
          stories.length === 0 && (
            <EmptyState
              title={`No stories found for “${query}”`}
              description="Try fewer or different words."
            />
          )
        }
        error="Could not search Hacker News."
      >
        {({ stories }) => (
          <ul aria-label="Results" className="flex flex-col divide-y divide-border-subtle">
            {stories.map((story) => (
              <ResultRow
                key={story.id}
                story={story}
                isSaved={savedStories.data?.some(({ id }) => id === story.id) ?? false}
                canSave={isUpToDate(savedStories)}
                onOpen={() => void openDialog(story)}
              />
            ))}
          </ul>
        )}
      </QueryView>
      {dialog === null ? null : (
        <SaveStoryDialog
          key={dialog.story.id}
          api={api}
          story={dialog.story}
          open={dialog.open}
          onOpenChange={(open) => setDialog({ ...dialog, open })}
        />
      )}
    </div>
  );
}

interface ResultRowProps {
  readonly story: Story;
  readonly isSaved: boolean;
  readonly canSave: boolean;
  readonly onOpen: () => void;
}

function ResultRow({ story, isSaved, canSave, onOpen }: ResultRowProps) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <StoryLink title={story.title} url={story.url} />
        <p className="text-sm text-content-secondary">
          {formatNumber(story.points)} points · {formatNumber(story.commentCount)} comments ·{" "}
          {formatTimeAgo(story.postedAt)}
          {isSaved ? " · Saved" : null}
        </p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        disabled={!canSave}
        focusableWhenDisabled
        aria-haspopup="dialog"
        aria-label={`${isSaved ? "Edit saved" : "Save"} story: ${story.title}`}
        onClick={onOpen}
      >
        {isSaved ? "Edit" : "Save"}
      </Button>
    </li>
  );
}
