import type { SavedStory } from "@croft/contracts";
import { QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createQueryClient } from "../../api/query.ts";
import type { StoriesApi } from "./api.ts";
import { SavedStories } from "./saved-stories.tsx";
import { StorySearch } from "./story-search.tsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const FOUND = {
  id: "7",
  title: "Bun 1.0",
  url: "https://bun.sh/",
  points: 1234,
  commentCount: 5,
  postedAt: "2026-01-01T00:00:00Z",
};

const SAVED: SavedStory = {
  id: "7",
  title: "Bun 1.0",
  note: "Benchmarks",
  url: "https://bun.sh/",
  savedAt: "2026-01-02T00:00:00Z",
};

function createFakeApi(initial: readonly SavedStory[] = []): StoriesApi {
  const saved = new Map(initial.map((story) => [story.id, story] as const));
  return {
    search: () =>
      Promise.resolve({ stories: [FOUND], fetchedAt: new Date().toISOString(), isStale: false }),
    listSaved: () => Promise.resolve([...saved.values()]),
    save: (id, story) => {
      const next = { ...story, id, savedAt: SAVED.savedAt };
      saved.set(id, next);
      return Promise.resolve(next);
    },
    remove: (id) => {
      saved.delete(id);
      return Promise.resolve();
    },
  };
}

function renderPage(page: ReactElement, queryClient = createQueryClient()) {
  const router = createRouter({
    routeTree: createRootRoute({ component: () => page }),
    history: createMemoryHistory(),
  });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

const ignore = () => undefined;

async function openSaveDialog() {
  await userEvent.click(await screen.findByRole("button", { name: "Save story: Bun 1.0" }));
  return within(await screen.findByRole("dialog", { name: "Save story" }));
}

describe("StorySearch", () => {
  it("reports a trimmed search and explains an empty one", async () => {
    const onSearch = vi.fn<(query: string) => void>();
    renderPage(<StorySearch query={undefined} onSearch={onSearch} api={createFakeApi()} />);
    const topic = await screen.findByRole("textbox", { name: "Topic" });
    await userEvent.type(topic, " {Enter}");
    expect(await screen.findByText("Search is required.")).toBeDefined();
    await userEvent.type(topic, "bun{Enter}");
    expect(onSearch).toHaveBeenCalledExactlyOnceWith("bun");
  });

  it("saves a story with a note, then offers to edit that note", async () => {
    renderPage(<StorySearch query="bun" onSearch={ignore} api={createFakeApi()} />);
    const dialog = await openSaveDialog();
    await userEvent.type(dialog.getByRole("textbox", { name: "Note" }), "Try it");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await userEvent.click(await screen.findByRole("button", { name: "Edit saved story: Bun 1.0" }));
    const note = await screen.findByRole("textbox", { name: "Note" });
    expect(note).toHaveProperty("value", "Try it");
  });

  it("keeps results readable but blocks saving until the saved list loads", async () => {
    const listSaved = vi
      .fn<StoriesApi["listSaved"]>()
      .mockRejectedValueOnce(new Error("down"))
      .mockResolvedValue([]);
    renderPage(
      <StorySearch query="bun" onSearch={ignore} api={{ ...createFakeApi(), listSaved }} />,
    );
    expect((await screen.findByRole("alert")).textContent).toContain("saving is off");
    expect(await screen.findByRole("link", { name: "Bun 1.0" })).toBeDefined();
    const save = screen.getByRole("button", { name: "Save story: Bun 1.0" });
    expect(save.getAttribute("aria-disabled")).toBe("true");

    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    await vi.waitFor(() => expect(save.getAttribute("aria-disabled")).not.toBe("true"));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it("starts from what another tab saved once the reader is back on this one", async () => {
    const listSaved = vi
      .fn<StoriesApi["listSaved"]>()
      .mockResolvedValueOnce([])
      .mockResolvedValue([SAVED]);
    renderPage(
      <StorySearch query="bun" onSearch={ignore} api={{ ...createFakeApi(), listSaved }} />,
    );
    await screen.findByRole("button", { name: "Save story: Bun 1.0" });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit saved story: Bun 1.0" }));
    const note = await screen.findByRole("textbox", { name: "Note" });
    expect(note).toHaveProperty("value", "Benchmarks");
  });

  it("asks again when the reader repeats the same search", async () => {
    const search = vi.fn<StoriesApi["search"]>(createFakeApi().search);
    renderPage(<StorySearch query="bun" onSearch={ignore} api={{ ...createFakeApi(), search }} />);
    await screen.findByRole("list", { name: "Results" });
    await userEvent.click(screen.getByRole("button", { name: "Search" }));
    await vi.waitFor(() => expect(search).toHaveBeenCalledTimes(2));
  });

  it("finishes a save while the list is still being read, and holds edits until it is", async () => {
    const listSaved = vi
      .fn<StoriesApi["listSaved"]>()
      .mockResolvedValueOnce([])
      .mockReturnValue(new Promise(ignore));
    renderPage(
      <StorySearch query="bun" onSearch={ignore} api={{ ...createFakeApi(), listSaved }} />,
    );
    const dialog = await openSaveDialog();
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    const edit = screen.getByRole("button", { name: "Edit saved story: Bun 1.0" });
    expect(edit.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(edit);
  });

  it("blocks saving when a refresh of the saved list fails after a save", async () => {
    const listSaved = vi
      .fn<StoriesApi["listSaved"]>()
      .mockResolvedValueOnce([])
      .mockRejectedValue(new Error("down"));
    renderPage(
      <StorySearch query="bun" onSearch={ignore} api={{ ...createFakeApi(), listSaved }} />,
    );
    const dialog = await openSaveDialog();
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    expect((await screen.findByRole("alert")).textContent).toContain("saving is off");
    const edit = await screen.findByRole("button", { name: "Edit saved story: Bun 1.0" });
    expect(edit.getAttribute("aria-disabled")).toBe("true");
  });

  it.each([
    ["results are", [FOUND]],
    ["empty result is", []],
  ])("says so when the %s old", async (_name, stories) => {
    const fetchedAt = new Date(Date.now() - 3_600_000).toISOString();
    const api: StoriesApi = {
      ...createFakeApi(),
      search: () => Promise.resolve({ stories, fetchedAt, isStale: true }),
    };
    renderPage(<StorySearch query="bun" onSearch={ignore} api={api} />);
    expect(await screen.findByText(/These results are from 1 hour ago/u)).toBeDefined();
  });

  it("keeps the age of old results current while the page stays open", async () => {
    vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"] });
    const fetchedAt = new Date(Date.now() - 3_600_000).toISOString();
    const api: StoriesApi = {
      ...createFakeApi(),
      search: () => Promise.resolve({ stories: [], fetchedAt, isStale: true }),
    };
    renderPage(<StorySearch query="bun" onSearch={ignore} api={api} />);
    await screen.findByText(/These results are from/u);
    act(() => {
      vi.advanceTimersByTime(2 * 3_600_000);
    });
    expect(screen.getByText(/These results are from 3 hours ago/u)).toBeDefined();
  });
});

describe("SavedStories", () => {
  it("shows an edited note when reading the list again fails, and blocks further changes", async () => {
    const listSaved = vi
      .fn<StoriesApi["listSaved"]>()
      .mockResolvedValueOnce([SAVED])
      .mockRejectedValue(new Error("down"));
    renderPage(<SavedStories api={{ ...createFakeApi([SAVED]), listSaved }} />);
    const more = await screen.findByRole("button", { name: "More actions: Bun 1.0" });
    await userEvent.click(more);
    await userEvent.click(await screen.findByRole("menuitem", { name: "Edit" }));
    await userEvent.type(await screen.findByRole("textbox", { name: "Note" }), " to read");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Benchmarks to read")).toBeDefined();
    expect((await screen.findByRole("alert")).textContent).toContain("may be out of date");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await userEvent.click(more);
    const items = await screen.findAllByRole("menuitem");
    expect(items.map((item) => item.getAttribute("aria-disabled"))).toStrictEqual(["true", "true"]);
  });

  it("removes a story after confirmation and moves focus to the heading", async () => {
    renderPage(<SavedStories api={createFakeApi([SAVED])} />);
    await userEvent.click(await screen.findByRole("button", { name: "More actions: Bun 1.0" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Remove" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove story" }));

    expect(await screen.findByText("Nothing saved yet")).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Saved stories" }));
  });
});
