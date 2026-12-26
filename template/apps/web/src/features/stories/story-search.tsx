import { storySearchSchema, type SavedStory } from "@croft/contracts";
import { formatNumber, formatTimeAgo } from "@croft/core/format";
import { Button, EmptyState, Field, Form, Input, Skeleton, SubmitButton } from "@croft/ui";
import { lazyRouteComponent } from "@tanstack/react-router";
import { useState } from "react";
import { QueryView } from "../../api/query-view.tsx";
import { useApiQuery } from "../../api/query.ts";
import { storiesApi, type StoriesApi, type Story } from "./api.ts";
import { useSavedStories } from "./queries.ts";
import { NewTabSwitch, StoryLink } from "./story-link.tsx";

// Downloaded with the first results, which keeps the first visit small.
const SaveStoryDialog = lazyRouteComponent(
  () => import("./save-story-dialog.tsx"),
  "SaveStoryDialog",
);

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
    queryFn: (signal) => {
      void SaveStoryDialog.preload?.();
      return api.search(query, signal);
    },
  });
  const savedStories = useSavedStories(api);

  const openDialog = async (story: Story | SavedStory): Promise<void> => {
    // Waiting here, not while rendering, avoids a React error that `lazyRouteComponent` logs.
    await SaveStoryDialog.preload?.();
    setDialog({ story, open: true });
  };

  return (
    <>
      {savedStories.isError ? (
        <p role="alert" className="text-sm text-content-danger">
          Could not load your saved stories, so saving is off for now.
        </p>
      ) : null}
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
                saved={savedStories.data?.find(({ id }) => id === story.id)}
                canSave={savedStories.isSuccess}
                onOpen={(shown) => void openDialog(shown)}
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
          onOpenChange={(open: boolean) => setDialog({ ...dialog, open })}
        />
      )}
    </>
  );
}

interface ResultRowProps {
  readonly story: Story;
  readonly saved: SavedStory | undefined;
  readonly canSave: boolean;
  readonly onOpen: (story: Story | SavedStory) => void;
}

function ResultRow({ story, saved, canSave, onOpen }: ResultRowProps) {
  return (
    <li className="flex items-center justify-between gap-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <StoryLink title={story.title} url={story.url} />
        <p className="text-sm text-content-secondary">
          {formatNumber(story.points)} points · {formatNumber(story.commentCount)} comments ·{" "}
          {formatTimeAgo(story.postedAt)}
          {saved === undefined ? null : " · Saved"}
        </p>
      </div>
      <Button
        variant="secondary"
        size="sm"
        disabled={!canSave}
        aria-haspopup="dialog"
        aria-label={`${saved === undefined ? "Save" : "Edit saved"} story: ${story.title}`}
        onClick={() => onOpen(saved ?? story)}
      >
        {saved === undefined ? "Save" : "Edit"}
      </Button>
    </li>
  );
}
