import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createQueryClient, useApiQuery } from "./query.ts";
import { QueryView } from "./query-view.tsx";

afterEach(() => {
  cleanup();
  onlineManager.setOnline(true);
});

type Load = () => Promise<readonly string[]>;

function Names({ load, enabled = true }: { readonly load: Load; readonly enabled?: boolean }) {
  const names = useApiQuery({ queryKey: ["names"], queryFn: load, enabled });
  return (
    <QueryView
      query={names}
      loading={<p>One moment</p>}
      renderEmpty={(data) => data.length === 0 && <p>Nobody yet</p>}
      error="Could not load names."
    >
      {(data) => <p>{data.join(", ")}</p>}
    </QueryView>
  );
}

function renderNames(load: Load, initiallyEnabled = true) {
  const queryClient = createQueryClient();
  const { queries } = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({ queries: { ...queries, retry: false } });
  const names = (enabled: boolean) => (
    <QueryClientProvider client={queryClient}>
      <Names load={load} enabled={enabled} />
    </QueryClientProvider>
  );
  const { rerender } = render(names(initiallyEnabled));
  return { queryClient, switchOff: () => rerender(names(false)) };
}

describe("QueryView", () => {
  it("shows loading, then the data", async () => {
    renderNames(() => Promise.resolve(["Ada", "Grace"]));
    expect(screen.getByRole("status").textContent).toBe("Loading");
    expect(screen.getByText("One moment")).toBeDefined();
    expect(await screen.findByText("Ada, Grace")).toBeDefined();
    expect(screen.queryByText("One moment")).toBeNull();
  });

  it("shows the empty state instead of the data", async () => {
    renderNames(() => Promise.resolve([]));
    expect(await screen.findByText("Nobody yet")).toBeDefined();
  });

  it("recovers from a failure when the reader tries again", async () => {
    const load = vi.fn<Load>().mockRejectedValueOnce(new Error("down")).mockResolvedValue(["Ada"]);
    renderNames(load);
    expect((await screen.findByRole("alert")).textContent).toContain("Could not load names.");
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Ada")).toBeDefined();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(document.activeElement?.textContent).toBe("Ada");
  });

  it("keeps showing earlier data when a refresh fails", async () => {
    const load = vi.fn<Load>().mockResolvedValueOnce(["Ada"]).mockRejectedValue(new Error("down"));
    const { queryClient } = renderNames(load);
    await screen.findByText("Ada");
    await queryClient.refetchQueries();
    expect((await screen.findByRole("alert")).textContent).toContain("may be out of date");
    expect(screen.getByText("Ada")).toBeDefined();
  });

  it("says so when there is no connection, instead of loading forever", async () => {
    onlineManager.setOnline(false);
    renderNames(() => Promise.reject(new TypeError("Failed to fetch")));
    expect((await screen.findByRole("alert")).textContent).toContain("Could not load names.");
  });

  it("shows nothing for a query that is switched off", () => {
    renderNames(() => Promise.resolve(["Ada"]), false);
    expect(document.body.textContent).toBe("");
  });

  it("drops the error and its retry when a failed query is switched off", async () => {
    const { switchOff } = renderNames(() => Promise.reject(new Error("down")));
    await screen.findByRole("alert");
    switchOff();
    expect(document.body.textContent).toBe("");
  });
});

describe("useApiQuery", () => {
  it("reads data that changes elsewhere whenever it is shown or returned to", async () => {
    const queryFn = vi.fn<Load>().mockResolvedValue([]);
    const queryClient = createQueryClient();
    const wrapper = ({ children }: { readonly children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const show = () =>
      renderHook(() => useApiQuery({ queryKey: ["names"], queryFn, changesElsewhere: true }), {
        wrapper,
      });
    const first = show();
    await vi.waitFor(() => expect(first.result.current.isSuccess).toBe(true));
    first.unmount();
    const second = show();
    expect(queryFn).toHaveBeenCalledTimes(2);
    await vi.waitFor(() => expect(second.result.current.isFetching).toBe(false));
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
    await vi.waitFor(() => expect(queryFn).toHaveBeenCalledTimes(3));
  });
});
