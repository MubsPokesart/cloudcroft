import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import type { GreetingApi } from "./api.ts";
import { GreetingCard } from "./greeting-card.tsx";

afterEach(cleanup);

interface FakeGreetingApi {
  readonly api: GreetingApi;
  readonly created: string[];
}

function createFakeApi(): FakeGreetingApi {
  const created: string[] = [];
  const api: GreetingApi = {
    get: (name) => Promise.resolve({ name, message: `Hello, ${name}!` }),
    create: (name) => {
      created.push(name);
      return Promise.resolve({ name, message: `Hello, ${name}!` });
    },
  };
  return { api, created };
}

function renderCard(api: GreetingApi) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <GreetingCard api={api} />
    </QueryClientProvider>,
  );
}

describe("GreetingCard", () => {
  it("greets the default name on first render", async () => {
    const { api } = createFakeApi();
    renderCard(api);

    expect(await screen.findByText("Hello, world!")).toBeDefined();
  });

  it("looks up the typed name and saves it", async () => {
    const user = userEvent.setup();
    const { api, created } = createFakeApi();
    renderCard(api);

    const input = screen.getByRole("textbox", { name: "Name" });
    await user.clear(input);
    await user.type(input, "Ada");

    expect(await screen.findByText("Hello, Ada!")).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Save greeting" }));
    expect(created).toEqual(["Ada"]);
  });

  it("disables saving when the name is blank", async () => {
    const user = userEvent.setup();
    const { api } = createFakeApi();
    renderCard(api);

    await user.clear(screen.getByRole("textbox", { name: "Name" }));

    expect(screen.getByRole("button", { name: "Save greeting" }).hasAttribute("disabled")).toBe(
      true,
    );
  });
});
