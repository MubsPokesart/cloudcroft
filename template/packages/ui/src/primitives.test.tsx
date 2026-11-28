import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Button, Dialog, DialogContent, DialogTrigger, EmptyState } from "./index.ts";

afterEach(cleanup);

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
});

describe("EmptyState", () => {
  it("renders the call to action", () => {
    render(<EmptyState title="No projects yet" action={<Button>Create project</Button>} />);
    expect(screen.getByRole("button", { name: "Create project" })).toBeDefined();
  });
});
