import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { requestJson } from "./request.ts";

function stubFetch() {
  const fetchStub = vi.fn<typeof fetch>(() => Promise.resolve(Response.json({ id: 1 })));
  vi.stubGlobal("fetch", fetchStub);
  return () => new Headers(fetchStub.mock.lastCall?.[1]?.headers);
}

describe("requestJson headers", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each([
    ["a Headers object", new Headers({ authorization: "Bearer t" })],
    ["entries", [["authorization", "Bearer t"]] satisfies [string, string][]],
    ["a plain object", { authorization: "Bearer t" }],
  ])("sends caller headers given as %s next to the JSON defaults", async (_form, headers) => {
    const sentHeaders = stubFetch();
    await requestJson("https://api.test/notes", {
      schema: z.object({ id: z.number() }),
      method: "POST",
      body: { title: "hi" },
      headers,
    });
    expect(Object.fromEntries(sentHeaders())).toStrictEqual({
      accept: "application/json",
      authorization: "Bearer t",
      "content-type": "application/json",
    });
  });

  it("lets the caller override a default", async () => {
    const sentHeaders = stubFetch();
    await requestJson("https://api.test/notes", {
      schema: z.object({ id: z.number() }),
      headers: { Accept: "application/vnd.api+json" },
    });
    expect(sentHeaders().get("accept")).toBe("application/vnd.api+json");
  });
});
