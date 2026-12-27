import type { SavedStory } from "@croft/contracts";
import { formatDateTime, formatTimeAgo } from "@croft/core/format";
import { useNow } from "@croft/core/react";
import {
  ConfirmDialog,
  CopyButton,
  EmptyState,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Skeleton,
} from "@croft/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { QueryView } from "../../api/query-view.tsx";
import { AppLink } from "../../shared/app-link.tsx";
import { storiesApi, type StoriesApi } from "./api.ts";
import { isUpToDate, updateSavedStories, useSavedStories } from "./queries.ts";
import { SaveStoryDialog } from "./save-story-dialog.tsx";

export function SavedStories({ api = storiesApi }: { readonly api?: StoriesApi }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const savedStories = useSavedStories(api);
  const now = useNow();
  const [chosen, setChosen] = useState<SavedStory | null>(null);
  const [open, setOpen] = useState<"edit" | "remove" | null>(null);
  const queryClient = useQueryClient();

  const choose = (story: SavedStory, action: "edit" | "remove"): void => {
    setChosen(story);
    setOpen(action);
  };

  const remove = async (id: string): Promise<void> => {
    await api.remove(id);
    updateSavedStories(queryClient, (stories) => stories.filter((story) => story.id !== id));
  };

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10">
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Saved stories
      </h1>
      <QueryView
        query={savedStories}
        loading={<Skeleton className="h-20" />}
        renderEmpty={(stories) =>
          stories.length === 0 && (
            <EmptyState
              title="Nothing saved yet"
              description="Stories you save show up here."
              action={<AppLink to="/">Search Hacker News</AppLink>}
            />
          )
        }
        error="Could not load your saved stories."
      >
        {(stories) => (
          <ul aria-label="Saved" className="flex flex-col divide-y divide-border-subtle">
            {stories.map((story) => (
              <SavedRow
                key={story.id}
                story={story}
                now={now}
                canChange={isUpToDate(savedStories)}
                onChoose={(action) => choose(story, action)}
              />
            ))}
          </ul>
        )}
      </QueryView>
      {chosen === null ? null : (
        <>
          <SaveStoryDialog
            key={chosen.id}
            api={api}
            story={chosen}
            open={open === "edit"}
            onOpenChange={(next) => setOpen(next ? "edit" : null)}
          />
          <ConfirmDialog
            open={open === "remove"}
            onOpenChange={(next) => setOpen(next ? "remove" : null)}
            title="Remove this story?"
            description={`“${chosen.title}” and its note will be gone for good.`}
            confirmLabel="Remove story"
            onConfirm={() => remove(chosen.id)}
            focusAfterConfirm={heading}
          />
        </>
      )}
    </section>
  );
}

interface SavedRowProps {
  readonly story: SavedStory;
  readonly now: number;
  readonly canChange: boolean;
  readonly onChoose: (action: "edit" | "remove") => void;
}

function SavedRow({ story, now, canChange, onChoose }: SavedRowProps) {
  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <Link href={story.url} tone="plain" className="wrap-anywhere">
          {story.title}
        </Link>
        {story.note === "" ? null : (
          <p className="text-sm whitespace-pre-wrap wrap-anywhere">{story.note}</p>
        )}
        <p className="text-sm text-content-secondary">
          Saved{" "}
          <time dateTime={story.savedAt} title={formatDateTime(story.savedAt)}>
            {formatTimeAgo(story.savedAt, now)}
          </time>
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <CopyButton value={story.url} size="sm" aria-label={`Copy link: ${story.title}`}>
          Copy link
        </CopyButton>
        <Menu>
          <MenuTrigger size="sm" aria-label={`More actions: ${story.title}`}>
            More
          </MenuTrigger>
          <MenuContent>
            <MenuItem disabled={!canChange} onClick={() => onChoose("edit")}>
              Edit
            </MenuItem>
            <MenuItem tone="danger" disabled={!canChange} onClick={() => onChoose("remove")}>
              Remove
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}
