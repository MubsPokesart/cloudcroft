// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { z } from "zod";
import { createSavedSetting } from "./saved-setting.ts";

const create = () => createSavedSetting("columns", z.number().max(4), 1);

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

it("keeps every component in step and survives a reload", () => {
  const useColumns = create();
  const first = renderHook(() => useColumns());
  const second = renderHook(() => useColumns());
  act(() => first.result.current[1](3));
  expect(second.result.current[0]).toBe(3);
  expect(renderHook(create()).result.current[0]).toBe(3);
});

it("follows another tab", () => {
  const { result } = renderHook(create());
  act(() => {
    localStorage.setItem("columns", "2");
    dispatchEvent(new StorageEvent("storage", { key: "columns" }));
  });
  expect(result.current[0]).toBe(2);
});

it.each(["{oops", '"wide"', "9"])("ignores %s in storage", (stored) => {
  localStorage.setItem("columns", stored);
  expect(renderHook(create()).result.current[0]).toBe(1);
});

it("still works until the page closes when storage is blocked", () => {
  const blocked = (): never => {
    throw new DOMException("denied", "SecurityError");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, clear: () => {} });
  const { result } = renderHook(create());
  act(() => result.current[1](2));
  expect(result.current[0]).toBe(2);
});
