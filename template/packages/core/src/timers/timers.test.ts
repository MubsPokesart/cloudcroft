import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { after, every, sleep } from "./timers.ts";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("sleep", () => {
  it("resolves after the delay", async () => {
    const done = sleep(50);
    await vi.advanceTimersByTimeAsync(50);
    await expect(done).resolves.toBeUndefined();
  });

  it("rejects with the abort reason when the signal aborts first", async () => {
    const controller = new AbortController();
    const done = sleep(1000, controller.signal);
    controller.abort(new Error("cancelled"));
    await expect(done).rejects.toThrow("cancelled");
  });
});

describe("after / every", () => {
  it("cancel functions stop pending callbacks", () => {
    const once = vi.fn<() => void>();
    const repeated = vi.fn<() => void>();
    const cancelOnce = after(100, once);
    const stopRepeated = every(100, repeated);
    vi.advanceTimersByTime(250);
    stopRepeated();
    cancelOnce();
    vi.advanceTimersByTime(500);
    expect(once).toHaveBeenCalledOnce();
    expect(repeated).toHaveBeenCalledTimes(2);
  });
});
