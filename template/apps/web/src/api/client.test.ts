import { afterEach, expect, it, vi } from "vitest";
import { apiClient, readOk } from "./client.ts";

afterEach(() => vi.unstubAllGlobals());

function answerWith(response: Response): void {
  vi.stubGlobal("fetch", () => Promise.resolve(response));
}

const remove = () => readOk(apiClient.api["saved-stories"][":id"].$delete({ param: { id: "1" } }));

it("does not take a web page for a successful answer", async () => {
  answerWith(new Response("<!doctype html>", { headers: { "content-type": "text/html" } }));
  await expect(remove()).rejects.toThrow("did not answer with JSON");
});

it("accepts an answer without a body", async () => {
  answerWith(new Response(null, { status: 204 }));
  await expect(remove()).resolves.not.toThrow();
});
