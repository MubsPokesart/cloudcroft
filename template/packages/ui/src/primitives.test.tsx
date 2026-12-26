import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as z from "zod/mini";
import {
  Button,
  Checkbox,
  ConfirmDialog,
  CopyButton,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  EmptyState,
  Field,
  Form,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  type Refusal,
  Select,
  SubmitButton,
  Switch,
  Textarea,
} from "./index.ts";

afterEach(cleanup);

/** A promise the test settles by hand, to look at the screen while something is running. */
function deferred() {
  let resolve = (): void => {};
  let reject = (_error: Error): void => {};
  const promise = new Promise<void>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

describe("Button", () => {
  it("invokes onClick and ignores presses while disabled", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn<() => void>();
    const { rerender } = render(<Button onClick={onClick}>Save</Button>);
    await user.click(screen.getByRole("button", { name: "Save" }));
    rerender(
      <Button onClick={onClick} disabled>
        Save
      </Button>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe("Dialog", () => {
  it("opens from its trigger and exposes an accessible title", async () => {
    const user = userEvent.setup();
    render(
      <Dialog>
        <DialogTrigger>Open settings</DialogTrigger>
        <DialogContent title="Settings" description="Tune your workspace." />
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Open settings" }));
    expect(await screen.findByRole("dialog", { name: "Settings" })).toBeDefined();
  });

  it("stays open while its form is saving, and keeps the input when saving fails", async () => {
    const user = userEvent.setup();
    const saving = deferred();
    render(
      <Dialog>
        <DialogTrigger>Rename</DialogTrigger>
        <DialogContent title="Rename project">
          <Form schema={z.object({ name: z.string() })} onSubmit={() => saving.promise}>
            <Field name="name" label="Name">
              <Input />
            </Field>
            <Checkbox name="pinned">Pin it</Checkbox>
            <DialogClose>Cancel</DialogClose>
          </Form>
        </DialogContent>
      </Dialog>,
    );
    await user.click(screen.getByRole("button", { name: "Rename" }));
    const name = await screen.findByRole("textbox", { name: "Name" });
    await user.type(name, "Croft{Enter}{Enter}");
    await user.type(name, " typed too late");
    await user.click(screen.getByRole("checkbox", { name: "Pin it" }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.keyboard("{Escape}");
    saving.reject(new Error("offline"));
    expect(await screen.findByRole("alert")).toBeDefined();
    expect(screen.getByDisplayValue("Croft")).toBe(name);
    const pinned = screen.getByRole("checkbox", { name: "Pin it" });
    expect(pinned.getAttribute("aria-checked")).toBe("false");

    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Form in a dialog or popover", () => {
  const named = z.object({ name: z.string().check(z.minLength(1, "Enter a name.")) });

  it("leaves the form around the dialog alone", async () => {
    const user = userEvent.setup();
    const saveProject = vi.fn<() => void>();
    const addOwner = vi.fn<() => void>();
    render(
      <Form schema={named} onSubmit={saveProject}>
        <Field name="name" label="Project">
          <Input />
        </Field>
        <Dialog>
          <DialogTrigger>New owner</DialogTrigger>
          <DialogContent title="New owner">
            <Form schema={named} onSubmit={addOwner}>
              <Field name="name" label="Owner">
                <Input defaultValue="Ada" />
              </Field>
            </Form>
          </DialogContent>
        </Dialog>
      </Form>,
    );
    const project = screen.getByRole("textbox", { name: "Project" });
    await user.type(project, "{Enter}");
    await user.click(screen.getByRole("button", { name: "New owner" }));
    await user.type(await screen.findByRole("textbox", { name: "Owner" }), "{Enter}");
    expect(addOwner).toHaveBeenCalledOnce();
    expect(screen.getByText("Enter a name.")).toBeDefined();

    await user.keyboard("{Escape}");
    await user.type(project, "Croft");
    await user.click(screen.getByRole("button", { name: "New owner" }));
    await user.type(await screen.findByRole("textbox", { name: "Owner" }), "{Enter}");
    expect(addOwner).toHaveBeenCalledTimes(2);
    expect(saveProject).not.toHaveBeenCalled();
  });

  it("leaves the form around a popover alone, also when the browser refuses a value", async () => {
    const user = userEvent.setup();
    const saveProject = vi.fn<() => void>();
    const addTag = vi.fn<() => void>();
    render(
      <Form schema={z.object({})} onSubmit={saveProject}>
        <Popover>
          <PopoverTrigger>New tag</PopoverTrigger>
          <PopoverContent>
            <Form schema={named} onSubmit={addTag}>
              <Field name="name" label="Tag">
                <Input defaultValue="urgent" />
              </Field>
            </Form>
          </PopoverContent>
        </Popover>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "New tag" }));
    const tag = await screen.findByRole<HTMLInputElement>("textbox", { name: "Tag" });
    await user.type(tag, "{Enter}");
    tag.setCustomValidity("The browser refuses this.");
    await user.type(tag, "{Enter}");
    expect(addTag).toHaveBeenCalledOnce();
    expect(saveProject).not.toHaveBeenCalled();
  });

  it("holds the dialog open until every form in it has saved", async () => {
    const user = userEvent.setup();
    const saving = deferred();
    render(
      <Dialog defaultOpen>
        <DialogContent title="Settings">
          <Form schema={z.object({})} onSubmit={() => saving.promise}>
            <SubmitButton>Save slowly</SubmitButton>
          </Form>
          <Form schema={z.object({})} onSubmit={() => {}}>
            <SubmitButton>Save at once</SubmitButton>
          </Form>
        </DialogContent>
      </Dialog>,
    );
    await user.click(await screen.findByRole("button", { name: "Save slowly" }));
    await user.click(screen.getByRole("button", { name: "Save at once" }));
    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Settings" })).toBeDefined();
    await act(async () => saving.resolve());
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Dialog closed before its form has saved", () => {
  function QuickAdd({ onSave }: { readonly onSave: () => Promise<void> }) {
    const [open, setOpen] = useState(false);
    const save = (): Promise<void> => {
      setOpen(false);
      return onSave();
    };
    return (
      <Dialog open={open} onOpenChange={(next) => setOpen(next)}>
        <DialogTrigger>Add</DialogTrigger>
        <DialogContent title="Add a task">
          <Form schema={z.object({})} onSubmit={save}>
            <SubmitButton>Save</SubmitButton>
          </Form>
        </DialogContent>
      </Dialog>
    );
  }

  it("opens again and can be dismissed while that save is still running", async () => {
    const user = userEvent.setup();
    const saving = deferred();
    render(<QuickAdd onSave={() => saving.promise} />);
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(await screen.findByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByRole("dialog", { name: "Add a task" })).toBeDefined();
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await act(async () => saving.resolve());
  });
});

describe("EmptyState", () => {
  it("renders the call to action", () => {
    render(<EmptyState title="No projects yet" action={<Button>Create project</Button>} />);
    expect(screen.getByRole("button", { name: "Create project" })).toBeDefined();
  });
});

describe("Form", () => {
  const schema = z.object({
    title: z.string().check(z.trim(), z.minLength(1, "Enter a title.")),
    note: z.string().check(z.maxLength(5, "Keep the note short.")),
    pinned: z.boolean(),
  });
  type Values = z.output<typeof schema>;

  function renderForm(onSubmit: (values: Values) => void | Promise<void | Refusal>) {
    render(
      <Form schema={schema} onSubmit={onSubmit}>
        <Field name="title" label="Title" hint="Shown to everyone.">
          <Input />
        </Field>
        <Field name="note" label="Note">
          <Textarea />
        </Field>
        <Checkbox name="pinned">Pin it</Checkbox>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    return {
      title: screen.getByRole("textbox", { name: "Title" }),
      note: screen.getByRole("textbox", { name: "Note" }),
      save: screen.getByRole("button", { name: "Save" }),
    };
  }

  it("shows each message on its field, focuses the first, and submits once fixed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: Values) => void>();
    const { title, note, save } = renderForm(onSubmit);

    await user.type(note, "too long");
    await user.click(save);
    const described = { name: "Title", description: "Shown to everyone. Enter a title." };
    expect(screen.getByRole("textbox", described)).toBe(title);
    expect(title.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Keep the note short.")).toBeDefined();
    expect(document.activeElement).toBe(title);

    await user.type(title, "  Hello ");
    await user.click(save);
    expect(screen.queryByText("Enter a title.")).toBeNull();
    expect(document.activeElement).toBe(note);

    await user.clear(note);
    await user.click(screen.getByRole("checkbox", { name: "Pin it" }));
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ title: "Hello", note: "", pinned: true });
  });

  it("shows a message with no matching field once on the form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<() => void>();
    render(
      <Form schema={z.object({ plan: z.string("Choose a plan.") })} onSubmit={onSubmit}>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByRole("alert").textContent).toBe("Choose a plan.");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows a message for a disabled field once", async () => {
    const user = userEvent.setup();
    render(
      <Form schema={z.object({ plan: z.string("Choose a plan.") })} onSubmit={() => {}}>
        <Field name="plan" label="Plan">
          <Input disabled />
        </Field>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getAllByText("Choose a plan.")).toHaveLength(1);
  });

  it("submits the choice of a labelled select", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: { readonly plan: "free" | "pro" }) => void>();
    render(
      <Form
        schema={z.object({ plan: z.enum(["free", "pro"], "Choose a plan.") })}
        onSubmit={onSubmit}
      >
        <Field name="plan" label="Plan">
          <Select
            options={[
              { label: "Free", value: "free" },
              { label: "Pro", value: "pro" },
            ]}
          />
        </Field>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    const select = screen.getByRole("combobox", { name: "Plan" });
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("Choose a plan.")).toBeDefined();
    expect(select.getAttribute("aria-invalid")).toBe("true");

    await user.click(select);
    await user.click(await screen.findByRole("option", { name: "Pro" }));
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ plan: "pro" });
  });

  it("labels a textarea that has its own id, and leaves a disabled one out", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<(values: { bio?: string | undefined }) => void>();
    render(
      <Form
        schema={z.object({ bio: z.optional(z.string()), old: z.optional(z.string()) })}
        onSubmit={onSubmit}
      >
        <Field name="bio" label="Bio">
          <Textarea id="bio-area" />
        </Field>
        <Field name="old" label="Old bio">
          <Textarea disabled defaultValue="Gone" />
        </Field>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    await user.click(screen.getByText("Bio"));
    await user.keyboard("Hi");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ bio: "Hi" });
  });

  it("clears an error that another field fixed", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn<() => void>();
    const matching = z
      .object({ password: z.string(), repeat: z.string() })
      .check(z.refine((v) => v.password === v.repeat, { path: ["repeat"], error: "No match." }));
    render(
      <Form schema={matching} onSubmit={onSubmit}>
        <Field name="password" label="Password">
          <Input />
        </Field>
        <Field name="repeat" label="Repeat">
          <Input />
        </Field>
        <SubmitButton>Save</SubmitButton>
      </Form>,
    );
    await user.type(screen.getByRole("textbox", { name: "Repeat" }), "abc");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(screen.getByText("No match.")).toBeDefined();
    await user.type(screen.getByRole("textbox", { name: "Password" }), "abc");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it("shows what the server turned down on its field and focuses it", async () => {
    const user = userEvent.setup();
    const onSubmit = vi
      .fn<() => Promise<void | Refusal>>()
      .mockResolvedValueOnce({ errors: { title: "This title is taken." } })
      .mockResolvedValueOnce();
    const { title, save } = renderForm(onSubmit);
    await user.type(title, "Hello");
    await user.click(save);
    expect(await screen.findByText("This title is taken.")).toBeDefined();
    expect(document.activeElement).toBe(title);

    await user.type(title, "Hello again");
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("This title is taken.")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("submits once while saving, and says so when saving fails", async () => {
    const user = userEvent.setup();
    const saving = deferred();
    const onSubmit = vi.fn<() => Promise<void>>(() => saving.promise);
    const { title, save } = renderForm(onSubmit);
    await user.type(title, "Hello{Enter}{Enter}");
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledOnce();

    saving.reject(new Error("offline"));
    expect((await screen.findByRole("alert")).textContent).toContain("Try again");
    await user.click(save);
    expect(onSubmit).toHaveBeenCalledTimes(2);
    expect(await screen.findByRole("alert")).toBeDefined();

    await user.clear(title);
    await user.click(save);
    expect(screen.getByText("Enter a title.")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("Switch", () => {
  it("toggles from its label and from the keyboard", async () => {
    const user = userEvent.setup();
    render(<Switch>Compact rows</Switch>);
    const control = screen.getByRole("switch", { name: "Compact rows", checked: false });
    await user.click(screen.getByText("Compact rows"));
    expect(control.getAttribute("aria-checked")).toBe("true");
    control.focus();
    await user.keyboard(" ");
    expect(control.getAttribute("aria-checked")).toBe("false");
  });
});

describe("ConfirmDialog", () => {
  function DeleteProject({ onConfirm }: { readonly onConfirm: () => Promise<void> }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <Button onClick={() => setOpen(true)}>Delete</Button>
        <ConfirmDialog
          open={open}
          onOpenChange={setOpen}
          title="Delete project?"
          description="This cannot be undone."
          confirmLabel="Delete project"
          onConfirm={onConfirm}
        />
      </>
    );
  }

  it("starts on Cancel, runs once, and cannot be dismissed while running", async () => {
    const user = userEvent.setup();
    const deleting = deferred();
    const onConfirm = vi.fn<() => Promise<void>>(() => deleting.promise);
    render(<DeleteProject onConfirm={onConfirm} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Delete project?" });
    await vi.waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" })),
    );

    const confirm = screen.getByRole("button", { name: "Delete project" });
    act(() => {
      confirm.click();
      confirm.click();
    });
    await user.click(confirm);
    await user.keyboard("{Escape}");
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(dialog.isConnected).toBe(true);

    deleting.resolve();
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Delete" }));
  });

  it("stays open and says so when the action fails", async () => {
    const user = userEvent.setup();
    render(<DeleteProject onConfirm={() => Promise.reject(new Error("offline"))} />);
    await user.click(screen.getByRole("button", { name: "Delete" }));
    await user.click(await screen.findByRole("button", { name: "Delete project" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Try again");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
  });
});

describe("Menu", () => {
  it("opens, moves and chooses from the keyboard, then returns focus", async () => {
    const user = userEvent.setup();
    const onRename = vi.fn<() => void>();
    render(
      <Menu>
        <MenuTrigger>Actions</MenuTrigger>
        <MenuContent>
          <MenuItem onClick={vi.fn<() => void>()}>Open</MenuItem>
          <MenuItem onClick={onRename}>Rename</MenuItem>
        </MenuContent>
      </Menu>,
    );
    const trigger = screen.getByRole("button", { name: "Actions" });
    trigger.focus();
    await user.keyboard("{Enter}");
    await screen.findByRole("menu");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onRename).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(document.activeElement).toBe(trigger));
  });
});

describe("CopyButton", () => {
  it("copies the value and says so", async () => {
    const user = userEvent.setup();
    render(<CopyButton value="croft">Copy name</CopyButton>);
    await user.click(screen.getByRole("button", { name: "Copy name" }));
    expect((await screen.findByRole("status")).textContent).toBe("Copied");
    expect(await navigator.clipboard.readText()).toBe("croft");
  });

  it("does not claim success for a value that arrived during the copy", async () => {
    const user = userEvent.setup();
    const copying = deferred();
    vi.spyOn(navigator.clipboard, "writeText").mockReturnValue(copying.promise);
    const { rerender } = render(<CopyButton value="first">Copy name</CopyButton>);
    await user.click(screen.getByRole("button", { name: "Copy name" }));
    rerender(<CopyButton value="second">Copy name</CopyButton>);
    await act(async () => copying.resolve());
    expect(screen.getByRole("status").textContent).toBe("");
    rerender(<CopyButton value="first">Copy name</CopyButton>);
    expect(screen.getByRole("status").textContent).toBe("Copied");
  });

  it("copies once for two clicks that arrive together", async () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<CopyButton value="croft">Copy name</CopyButton>);
    const copy = screen.getByRole("button", { name: "Copy name" });
    await act(async () => {
      copy.click();
      copy.click();
    });
    expect(writeText).toHaveBeenCalledOnce();
  });

  it("does not claim success when the browser refuses", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<CopyButton value="croft">Copy name</CopyButton>);
    await user.click(screen.getByRole("button", { name: "Copy name" }));
    expect((await screen.findByRole("button")).textContent).toBe("Could not copy");
    expect(screen.queryByText("Copied")).toBeNull();
  });
});
