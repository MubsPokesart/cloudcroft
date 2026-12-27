// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { createLocalStore } from "./local-store.ts";

const create = () => createLocalStore("tasks", z.array(z.string().max(9)), []);
const add = (task: string) => (tasks: string[]) => [...tasks, task];

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("keeps every component in step and survives a reload", () => {
  const useTasks = create();
  const first = renderHook(() => useTasks());
  const second = renderHook(() => useTasks());
  act(() => {
    expect(first.result.current[1](add("Read"))).toBe(true);
  });
  expect(second.result.current[0]).toEqual(["Read"]);
  expect(renderHook(create()).result.current[0]).toEqual(["Read"]);
});

it("follows another tab, and adds to what that tab just saved", () => {
  const { result } = renderHook(create());
  act(() => {
    localStorage.setItem("tasks", '["Theirs"]');
    dispatchEvent(new StorageEvent("storage", { key: "tasks" }));
  });
  expect(result.current[0]).toEqual(["Theirs"]);
  localStorage.setItem("tasks", '["Theirs","Newer"]');
  act(() => void result.current[1](add("Mine")));
  expect(result.current[0]).toEqual(["Theirs", "Newer", "Mine"]);
});

it.each(["{oops", '"wide"', '["Far too long"]'])(
  "starts empty for %s, and keeps a copy before saving over it",
  (stored) => {
    localStorage.setItem("tasks", stored);
    const { result } = renderHook(create());
    expect(result.current[0]).toEqual([]);
    act(() => void result.current[1](add("Read")));
    expect(result.current[0]).toEqual(["Read"]);
    expect(localStorage.getItem("tasks.unreadable")).toBe(stored);
  },
);

it.each([
  ["is blocked", true],
  ["is full", false],
])(
  "says a change was not kept when storage %s, and shows it until the page closes",
  (_n, noRead) => {
    localStorage.setItem("tasks", '["Old"]');
    const { localStorage: real } = globalThis;
    const refuse = (): never => {
      throw new DOMException("no", "QuotaExceededError");
    };
    vi.stubGlobal("localStorage", {
      getItem: noRead ? refuse : (key: string) => real.getItem(key),
      setItem: refuse,
    });
    const { result } = renderHook(create());
    act(() => {
      expect(result.current[1](add("New"))).toBe(false);
    });
    expect(result.current[0]).toEqual(noRead ? ["New"] : ["Old", "New"]);
    vi.unstubAllGlobals();
  },
);
