import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { createSavedSetting, useSavedSetting } from "./saved-setting.ts";

const KEY = "layout";
const schema = z.object({ columns: z.number().max(4) });

function createLayout() {
  return createSavedSetting({ key: KEY, schema, fallback: { columns: 1 } });
}

/** What the browser does in this tab after another tab changes storage. */
function changeFromAnotherTab(text: string): void {
  localStorage.setItem(KEY, text);
  dispatchEvent(new StorageEvent("storage", { key: KEY }));
}

function refuse(): never {
  throw new DOMException("denied", "SecurityError");
}

function blockStorage(): void {
  vi.stubGlobal("localStorage", { getItem: refuse, setItem: refuse });
}

/** What a full browser does: reads work, writes fail. */
function refuseWrites(): void {
  const { localStorage: storage } = globalThis;
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.getItem(key),
    setItem: refuse,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("useSavedSetting", () => {
  it("keeps every component in step and survives a reload", () => {
    const layout = createLayout();
    const first = renderHook(() => useSavedSetting(layout));
    const second = renderHook(() => useSavedSetting(layout));
    act(() => {
      expect(first.result.current[1]({ columns: 3 })).toBe(true);
    });
    expect(second.result.current[0]).toEqual({ columns: 3 });
    expect(createLayout().read()).toEqual({ columns: 3 });
  });

  it("follows a change made in another tab, including clearing all storage", () => {
    const layout = createLayout();
    const { result } = renderHook(() => useSavedSetting(layout));
    act(() => changeFromAnotherTab('{"columns":2}'));
    expect(result.current[0]).toEqual({ columns: 2 });
    act(() => {
      localStorage.clear();
      dispatchEvent(new StorageEvent("storage", { key: null }));
    });
    expect(result.current[0]).toEqual({ columns: 1 });
  });

  it.each([
    ["text that is not JSON", "{oops"],
    ["a value from an older version", '"wide"'],
    ["a value outside the limits", '{"columns":9}'],
  ])("uses the fallback for %s", (_name, stored) => {
    localStorage.setItem(KEY, stored);
    const { result } = renderHook(() => useSavedSetting(createLayout()));
    expect(result.current[0]).toEqual({ columns: 1 });
  });

  it("works for the life of the tab when storage is blocked, and says it was not kept", () => {
    blockStorage();
    const layout = createLayout();
    const { result } = renderHook(() => useSavedSetting(layout));
    expect(result.current[0]).toEqual({ columns: 1 });
    act(() => {
      expect(result.current[1]({ columns: 2 })).toBe(false);
    });
    expect(result.current[0]).toEqual({ columns: 2 });
  });
});

describe("createSavedSetting", () => {
  it("cleans a value the same way whether or not it could be stored", () => {
    const name = createSavedSetting({ key: KEY, schema: z.string().trim(), fallback: " me " });
    expect(name.read()).toBe("me");
    blockStorage();
    name.write(" Ada ");
    expect(name.read()).toBe("Ada");
  });

  it("drops a value that could not be stored once another tab stores one", () => {
    const layout = createLayout();
    refuseWrites();
    expect(layout.write({ columns: 2 })).toBe(false);
    expect(layout.read()).toEqual({ columns: 2 });
    vi.unstubAllGlobals();
    localStorage.setItem(KEY, '{"columns":3}');
    expect(layout.read()).toEqual({ columns: 3 });
  });

  it("follows another tab that writes at the same moment", () => {
    const { localStorage: storage } = globalThis;
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => storage.getItem(key),
      setItem: (key: string) => storage.setItem(key, '{"columns":3}'),
    });
    const layout = createLayout();
    layout.write({ columns: 2 });
    expect(layout.read()).toEqual({ columns: 3 });
  });

  it("rejects a fallback that would not survive being stored", () => {
    expect(() => createSavedSetting({ key: KEY, schema: z.date(), fallback: new Date(0) })).toThrow(
      'Invalid saved setting "layout"',
    );
  });

  it("rejects an invalid value without touching the stored one", () => {
    const layout = createLayout();
    layout.write({ columns: 2 });
    expect(() => layout.write({ columns: 9 })).toThrow("columns");
    expect(layout.read()).toEqual({ columns: 2 });
  });
});
