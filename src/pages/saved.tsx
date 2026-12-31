import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import type { z } from "zod";
import { api, ok, queryClient, savedStories } from "@/api.ts";
import { formatDateTime, formatTimeAgo } from "@/lib/format.ts";
import { useNow } from "@/lib/timers.ts";
import { storyNote, type SavedStory } from "@/shared/stories.ts";
import {
  AppLink,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogClose,
  DialogContent,
  EmptyState,
  Field,
  Form,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  QueryView,
  Skeleton,
  SubmitButton,
  Textarea,
} from "@/ui/index.ts";

export const Route = createFileRoute("/saved")({ component: Saved });

type Action = "edit" | "remove";

function Saved() {
  const heading = useRef<HTMLHeadingElement>(null);
  const stories = useQuery(savedStories);
  const now = useNow();
  // The story stays chosen while its dialog closes, so the words do not vanish first.
  const [chosen, setChosen] = useState<SavedStory | null>(null);
  const [open, setOpen] = useState<Action | null>(null);

  const choose = (story: SavedStory, action: Action): void => {
    setChosen(story);
    setOpen(action);
  };

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold outline-none">
        Saved stories
      </h1>
      <QueryView
        query={stories}
        loading={<Skeleton className="h-20" />}
        empty={(list) =>
          list.length === 0 && (
            <EmptyState
              title="Nothing saved yet"
              description="Stories you save show up here."
              action={<AppLink to="/">Search Hacker News</AppLink>}
            />
          )
        }
        error="Could not load your saved stories."
      >
        {(list) => (
          <ul aria-label="Saved" className="flex flex-col divide-y divide-border-subtle">
            {list.map((story) => (
              <Row
                key={story.id}
                story={story}
                now={now}
                onChoose={(action) => choose(story, action)}
              />
            ))}
          </ul>
        )}
      </QueryView>
      {chosen === null ? null : (
        <>
          <NoteDialog story={chosen} open={open === "edit"} onClose={() => setOpen(null)} />
          <ConfirmDialog
            open={open === "remove"}
            onOpenChange={() => setOpen(null)}
            title="Remove this story?"
            description={`“${chosen.title}” and its note will be gone for good.`}
            confirmLabel="Remove story"
            onConfirm={async () => {
              await ok(api.stories[":id"].$delete({ param: { id: chosen.id } }));
              await queryClient.invalidateQueries(savedStories);
            }}
            focusAfterConfirm={heading}
          />
        </>
      )}
    </>
  );
}

interface RowProps {
  readonly story: SavedStory;
  readonly now: number;
  readonly onChoose: (action: Action) => void;
}

function Row({ story, now, onChoose }: RowProps) {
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
          <MenuTrigger size="sm" aria-label={`More: ${story.title}`}>
            More
          </MenuTrigger>
          <MenuContent>
            <MenuItem onClick={() => onChoose("edit")}>Edit note</MenuItem>
            <MenuItem tone="danger" onClick={() => onChoose("remove")}>
              Remove
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}

interface NoteDialogProps {
  readonly story: SavedStory;
  readonly open: boolean;
  readonly onClose: () => void;
}

function NoteDialog({ story, open, onClose }: NoteDialogProps) {
  const save = async (json: z.output<typeof storyNote>): Promise<void> => {
    await ok(api.stories[":id"].$patch({ param: { id: story.id }, json }));
    await queryClient.invalidateQueries(savedStories);
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={() => onClose()}>
      <DialogContent title="Edit note" description={story.title}>
        <Form schema={storyNote} onSubmit={save}>
          <Field name="note" label="Note" hint="Why is it worth reading?">
            <Textarea defaultValue={story.note} />
          </Field>
          <div className="flex justify-end gap-2">
            <DialogClose>Cancel</DialogClose>
            <SubmitButton>Save</SubmitButton>
          </div>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
