import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

function renderNames(load: Load, enabled = true) {
  const queryClient = createQueryClient();
  const { queries } = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({ queries: { ...queries, retry: false } });
  render(
    <QueryClientProvider client={queryClient}>
      <Names load={load} enabled={enabled} />
    </QueryClientProvider>,
  );
  return queryClient;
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
    const queryClient = renderNames(load);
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
});
