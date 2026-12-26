import { afterEach, describe, expect, it } from "vitest";
import { storiesApi } from "./api.ts";

const STORY = { title: "Bun 1.0", note: "", url: "https://bun.sh/" };
const signal = AbortSignal.timeout(10_000);

afterEach(() => localStorage.clear());

describe("storiesApi", () => {
  it("lists the newest first and updates a story in place", async () => {
    await storiesApi.save("1", STORY);
    await storiesApi.save("2", STORY);
    await storiesApi.save("1", { ...STORY, note: "Read it" });
    await expect(storiesApi.listSaved(signal)).resolves.toMatchObject([
      { id: "2", note: "" },
      { id: "1", note: "Read it" },
    ]);
    await storiesApi.remove("2");
    await expect(storiesApi.listSaved(signal)).resolves.toMatchObject([{ id: "1" }]);
  });

  it("refuses a story it could not read back", async () => {
    await storiesApi.save("1", STORY);
    await expect(storiesApi.save("not-a-number", STORY)).rejects.toThrow("Unknown story.");
    await expect(storiesApi.listSaved(signal)).resolves.toHaveLength(1);
  });

  it("refuses to work on a list it cannot read instead of erasing it", async () => {
    const stored = JSON.stringify([{ id: "1", title: "From an older version" }]);
    localStorage.setItem("saved-stories", stored);
    await expect(storiesApi.listSaved(signal)).rejects.toThrow("saved-stories");
    await expect(storiesApi.save("2", STORY)).rejects.toThrow("saved-stories");
    expect(localStorage.getItem("saved-stories")).toBe(stored);
  });
});
