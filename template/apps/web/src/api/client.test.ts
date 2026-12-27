import { afterEach, expect, it, vi } from "vitest";
import { apiClient, readOk } from "./client.ts";

afterEach(() => vi.unstubAllGlobals());

function answerWith(response: Response): void {
  vi.stubGlobal("fetch", () => Promise.resolve(response));
}

const remove = () => readOk(apiClient.api["saved-stories"][":id"].$delete({ param: { id: "1" } }));

it.each(["text/html", "application/jsonp"])(
  "does not take %s for a successful answer",
  async (type) => {
    answerWith(new Response("<!doctype html>", { headers: { "content-type": type } }));
    await expect(remove()).rejects.toThrow("did not answer with JSON");
  },
);

it("accepts JSON however its type is written", async () => {
  answerWith(
    Response.json([], { headers: { "content-type": "Application/JSON ; charset=utf-8" } }),
  );
  await expect(readOk(apiClient.api["saved-stories"].$get())).resolves.toStrictEqual([]);
});

it("accepts an answer without a body", async () => {
  answerWith(new Response(null, { status: 204 }));
  await expect(remove()).resolves.toBeUndefined();
});
