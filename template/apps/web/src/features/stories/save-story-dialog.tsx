import { storyNoteSchema, type StoryNote } from "@croft/contracts";
import {
  Dialog,
  DialogClose,
  DialogContent,
  Field,
  Form,
  Input,
  SubmitButton,
  Textarea,
  toast,
} from "@croft/ui";
import { useQueryClient } from "@tanstack/react-query";
import type { StoriesApi } from "./api.ts";
import { updateSavedStories } from "./queries.ts";

export interface SaveStoryDialogProps {
  readonly api: StoriesApi;
  /** What the fields start with. `note` is missing until the story is saved. */
  readonly story: {
    readonly id: string;
    readonly title: string;
    readonly url: string;
    readonly note?: string;
  };
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** Saves a story, or edits one that is already saved. */
export function SaveStoryDialog({ api, story, open, onOpenChange }: SaveStoryDialogProps) {
  const queryClient = useQueryClient();

  const save = async (values: StoryNote): Promise<void> => {
    const saved = await api.save(story.id, { ...values, url: story.url });
    await updateSavedStories(queryClient, (stories) =>
      stories.some(({ id }) => id === saved.id)
        ? stories.map((other) => (other.id === saved.id ? saved : other))
        : [saved, ...stories],
    );
    toast({ title: "Story saved", type: "success" });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => onOpenChange(next)}>
      <DialogContent title="Save story">
        <Form schema={storyNoteSchema} onSubmit={save}>
          <Field name="title" label="Title">
            <Input defaultValue={story.title} />
          </Field>
          <Field name="note" label="Note" hint="Optional. Why is it worth reading?">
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
