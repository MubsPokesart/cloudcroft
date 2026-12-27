import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDebouncedValue, useNow, useTimeout } from "./timers.ts";

type TimeoutProps = { readonly callback: () => void; readonly delay: number | null };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("useTimeout", () => {
  it("fires the latest callback once", () => {
    const first = vi.fn<() => void>();
    const latest = vi.fn<() => void>();
    const { rerender } = renderHook(
      ({ callback, delay }: TimeoutProps) => useTimeout(callback, delay),
      { initialProps: { callback: first, delay: 100 } },
    );
    rerender({ callback: latest, delay: 100 });
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(first).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledOnce();
  });

  it("is cancelled by a null delay", () => {
    const callback = vi.fn<() => void>();
    const initialProps: TimeoutProps = { callback, delay: 100 };
    const { rerender } = renderHook(({ delay }: TimeoutProps) => useTimeout(callback, delay), {
      initialProps,
    });
    rerender({ callback, delay: null });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(callback).not.toHaveBeenCalled();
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

describe("useNow", () => {
  it("moves on while the page stays open", () => {
    const start = Date.now();
    const { result } = renderHook(() => useNow());
    expect(result.current).toBe(start);
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(result.current).toBe(start + 60_000);
  });
});
