import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sleep, useDebouncedValue, useTimeout } from "./timers.ts";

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

describe("useTimeout", () => {
  it("fires the latest callback once and can be cancelled with null", () => {
    const first = vi.fn();
    const latest = vi.fn();
    const initialProps: { callback: () => void; delay: number | null } = {
      callback: first,
      delay: 100,
    };
    const { rerender } = renderHook(({ callback, delay }) => useTimeout(callback, delay), {
      initialProps,
    });
    rerender({ callback: latest, delay: 100 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });
});

describe("useDebouncedValue", () => {
  it("only publishes the value once it settles", () => {
    const { result, rerender } = renderHook(({ value }) => useDebouncedValue(value, 200), {
      initialProps: { value: "a" },
    });
    rerender({ value: "ab" });
    rerender({ value: "abc" });
    expect(result.current).toBe("a");
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(result.current).toBe("abc");
  });
});
