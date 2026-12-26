import { storyNoteSchema, type StoryNote } from "@croft/contracts";
import {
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
import { refreshSavedStories } from "./queries.ts";

export interface SaveStoryDialogProps {
  readonly api: StoriesApi;
  readonly story: { readonly id: string; readonly title: string; readonly url: string };
  /** The note already saved with this story, or "". */
  readonly note: string;
  readonly onSaved: () => void;
}

/** Goes inside a `Dialog`. Saves a story, or edits one that is already saved. */
export function SaveStoryDialog({ api, story, note, onSaved }: SaveStoryDialogProps) {
  const queryClient = useQueryClient();

  const save = async (values: StoryNote): Promise<void> => {
    await api.save(story.id, { ...values, url: story.url });
    await refreshSavedStories(queryClient);
    toast({ title: "Story saved", type: "success" });
    onSaved();
  };

  return (
    <DialogContent title="Save story">
      <Form schema={storyNoteSchema} onSubmit={save}>
        <Field name="title" label="Title">
          <Input defaultValue={story.title} />
        </Field>
        <Field name="note" label="Note" hint="Optional. Why is it worth reading?">
          <Textarea defaultValue={note} />
        </Field>
        <div className="flex justify-end gap-2">
          <DialogClose>Cancel</DialogClose>
          <SubmitButton>Save</SubmitButton>
        </div>
      </Form>
    </DialogContent>
  );
}
