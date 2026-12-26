import type { SavedStory } from "@croft/contracts";
import { formatDateTime, formatTimeAgo } from "@croft/core/format";
import {
  ConfirmDialog,
  CopyButton,
  Dialog,
  EmptyState,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Skeleton,
} from "@croft/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type RefObject } from "react";
import { QueryView } from "../../api/query-view.tsx";
import { AppLink } from "../../shared/app-link.tsx";
import { storiesApi, type StoriesApi } from "./api.ts";
import { refreshSavedStories, useSavedStories } from "./queries.ts";
import { SaveStoryDialog } from "./save-story-dialog.tsx";
import { NewTabSwitch, StoryLink } from "./story-link.tsx";

export function SavedStories({ api = storiesApi }: { readonly api?: StoriesApi }) {
  const heading = useRef<HTMLHeadingElement>(null);
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-6 py-10">
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Saved stories
      </h1>
      <NewTabSwitch />
      <QueryView
        query={useSavedStories(api)}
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
              <SavedRow key={story.id} api={api} story={story} heading={heading} />
            ))}
          </ul>
        )}
      </QueryView>
    </section>
  );
}

interface SavedRowProps {
  readonly api: StoriesApi;
  readonly story: SavedStory;
  readonly heading: RefObject<HTMLHeadingElement | null>;
}

function SavedRow({ api, story, heading }: SavedRowProps) {
  const [open, setOpen] = useState<"edit" | "remove" | null>(null);
  const queryClient = useQueryClient();

  const remove = async (): Promise<void> => {
    await api.remove(story.id);
    void refreshSavedStories(queryClient);
  };

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <StoryLink title={story.title} url={story.url} />
        {story.note === "" ? null : (
          <p className="text-sm whitespace-pre-wrap wrap-anywhere">{story.note}</p>
        )}
        <p className="text-sm text-content-secondary">
          Saved{" "}
          <time dateTime={story.savedAt} title={formatDateTime(story.savedAt)}>
            {formatTimeAgo(story.savedAt)}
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
            <MenuItem onClick={() => setOpen("edit")}>Edit</MenuItem>
            <MenuItem tone="danger" onClick={() => setOpen("remove")}>
              Remove
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <Dialog open={open === "edit"} onOpenChange={(next) => setOpen(next ? "edit" : null)}>
        <SaveStoryDialog api={api} story={story} note={story.note} onSaved={() => setOpen(null)} />
      </Dialog>
      <ConfirmDialog
        open={open === "remove"}
        onOpenChange={(next) => setOpen(next ? "remove" : null)}
        title="Remove this story?"
        description={`“${story.title}” and its note will be gone for good.`}
        confirmLabel="Remove story"
        onConfirm={remove}
        focusAfterConfirm={heading}
      />
    </li>
  );
}
