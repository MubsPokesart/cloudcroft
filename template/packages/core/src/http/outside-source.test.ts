import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { createOutsideSource } from "./outside-source.ts";

const URL = "https://api.test/rates";
const MINUTE = 60_000;

type Reply = () => Promise<Response>;

const answer =
  (rate: number): Reply =>
  () =>
    Promise.resolve(Response.json({ rate }));
const status =
  (code: number): Reply =>
  () =>
    Promise.resolve(new Response("no", { status: code }));
const text =
  (body: string): Reply =>
  () =>
    Promise.resolve(new Response(body));
const offline: Reply = () => Promise.reject(new TypeError("fetch failed"));

/** Replies in order, then keeps giving the last reply. */
function stubFetch(first: Reply, ...rest: readonly Reply[]) {
  const queue = [first, ...rest];
  let current = first;
  const fetchStub = vi.fn<typeof fetch>(() => {
    current = queue.shift() ?? current;
    return current();
  });
  vi.stubGlobal("fetch", fetchStub);
  return fetchStub;
}
function createRates() {
  return createOutsideSource({
    schema: z.object({ rate: z.number() }),
    freshForMs: MINUTE,
    staleForMs: 60 * MINUTE,
  });
}

/** Settles `promise` while running every retry delay. */
async function settle<T>(promise: Promise<T>): Promise<PromiseSettledResult<T>> {
  const [[result]] = await Promise.all([Promise.allSettled([promise]), vi.runAllTimersAsync()]);
  return result;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("createOutsideSource caching", () => {
  it("serves a fresh answer without calling the API again, then refreshes it", async () => {
    const fetchStub = stubFetch(answer(1), answer(2));
    const read = createRates();
    await read(URL);
    vi.advanceTimersByTime(MINUTE - 1);
    await expect(read(URL)).resolves.toMatchObject({ data: { rate: 1 } });
    expect(fetchStub).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await expect(read(URL)).resolves.toMatchObject({ data: { rate: 2 }, staleBecause: null });
  });

  it("shares one request between simultaneous readers of the same URL", async () => {
    const fetchStub = stubFetch(answer(1));
    const read = createRates();
    await Promise.all([read(URL), read(URL), read(`${URL}?day=1`)]);
    expect(fetchStub).toHaveBeenCalledTimes(2);
  });

  it("forgets the oldest URL instead of growing without limit", async () => {
    const fetchStub = stubFetch(answer(1));
    const read = createRates();
    for (let page = 0; page <= 100; page += 1) await read(`${URL}?page=${page}`);
    await read(`${URL}?page=100`);
    expect(fetchStub).toHaveBeenCalledTimes(101);
    await read(`${URL}?page=0`);
    expect(fetchStub).toHaveBeenCalledTimes(102);
  });
});

describe("createOutsideSource failures", () => {
  it.each([
    ["a network failure", offline],
    ["a 503", status(503)],
    ["a 408", status(408)],
  ])("recovers from %s by retrying", async (_name, failure) => {
    stubFetch(failure, failure, answer(3));
    await expect(settle(createRates()(URL))).resolves.toMatchObject({
      value: { data: { rate: 3 } },
    });
  });

  it("gives up after two retries", async () => {
    const fetchStub = stubFetch(status(503));
    await expect(settle(createRates()(URL))).resolves.toMatchObject({ reason: { status: 503 } });
    expect(fetchStub).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["a 404", status(404)],
    ["a 429", status(429)],
    ["a body that is not JSON", text("<html>")],
    ["a body with the wrong shape", text('{"rate":"high"}')],
  ])("does not retry %s", async (_name, failure) => {
    const fetchStub = stubFetch(failure);
    await expect(settle(createRates()(URL))).resolves.toMatchObject({ status: "rejected" });
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it("stops retrying when the total time is spent", async () => {
    const slowFailure: Reply = async () => {
      vi.advanceTimersByTime(900);
      return offline();
    };
    const fetchStub = stubFetch(slowFailure);
    const read = createOutsideSource({ schema: z.unknown(), freshForMs: 0, timeoutMs: 1000 });
    await expect(settle(read(URL))).resolves.toMatchObject({ status: "rejected" });
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it("recovers on the next read after a failure", async () => {
    stubFetch(status(404), answer(4));
    const read = createRates();
    await settle(read(URL));
    await expect(read(URL)).resolves.toMatchObject({ data: { rate: 4 } });
  });
});

describe("createOutsideSource stale answers", () => {
  it.each([
    ["the API is down", offline, "fetch failed"],
    ["the API is rate limiting", status(429), "HTTP 429"],
    ["the API is rate limiting the way GitHub does", status(403), "HTTP 403"],
    ["the API changed shape", text("{}"), "Invalid response"],
  ])("serves the last good answer and says why when %s", async (_name, failure, reason) => {
    stubFetch(answer(1), failure);
    const read = createRates();
    const first = await read(URL);
    vi.advanceTimersByTime(5 * MINUTE);
    const [second] = await Promise.all([read(URL), vi.runAllTimersAsync()]);
    expect(second.data).toEqual({ rate: 1 });
    expect(second.fetchedAt).toEqual(first.fetchedAt);
    expect(second.staleBecause?.message).toContain(reason);
  });

  it("leaves a failing API alone for a while, then asks it again", async () => {
    const fetchStub = stubFetch(answer(1), status(429), answer(2));
    const read = createRates();
    await read(URL);
    vi.advanceTimersByTime(MINUTE);
    await read(URL);
    vi.advanceTimersByTime(29_999);
    await expect(read(URL)).resolves.toMatchObject({
      data: { rate: 1 },
      staleBecause: { status: 429 },
    });
    expect(fetchStub).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(1);
    await expect(read(URL)).resolves.toMatchObject({ data: { rate: 2 }, staleBecause: null });
  });

  it.each([
    ["the answer is too old", 61, status(503)],
    ["the API says the request itself is wrong", 5, status(401)],
  ])("fails instead of serving old data when %s", async (_name, ageMinutes, failure) => {
    stubFetch(answer(1), failure);
    const read = createRates();
    await read(URL);
    vi.advanceTimersByTime(ageMinutes * MINUTE);
    await expect(settle(read(URL))).resolves.toMatchObject({ status: "rejected" });
  });

  it("does not bring an answer back in an outage once the API said it is gone", async () => {
    stubFetch(answer(1), status(404), status(503));
    const read = createRates();
    await read(URL);
    vi.advanceTimersByTime(MINUTE);
    await expect(settle(read(URL))).resolves.toMatchObject({ reason: { status: 404 } });
    await expect(settle(read(URL))).resolves.toMatchObject({ reason: { status: 503 } });
  });
});
