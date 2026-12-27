import { useSyncExternalStore } from "react";
import type { z } from "zod";

/**
 * A choice remembered in this browser, such as a theme or a filter. Call it once at the top of a
 * file; it returns a hook that works like `useState` and stays in step across components and tabs.
 * Anything a person would miss belongs in the database instead.
 */
export function createSavedSetting<S extends z.ZodType>(
  key: string,
  schema: S,
  fallback: z.output<S>,
) {
  type Value = z.output<S>;
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let value: Value = fallback;

  function read(): Value {
    try {
      const stored = localStorage.getItem(key);
      if (stored !== text) {
        text = stored;
        value =
          stored === null ? fallback : (schema.safeParse(JSON.parse(stored)).data ?? fallback);
      }
    } catch {
      // Storage is blocked or holds something else: keep the last good value.
    }
    return value;
  }

  function write(next: Value): void {
    value = next;
    try {
      text = JSON.stringify(next);
      localStorage.setItem(key, text);
    } catch {
      text = null;
    }
    for (const listener of listeners) listener();
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      removeEventListener("storage", listener);
    };
  }

  return function useSavedSetting(): readonly [Value, (next: Value) => void] {
    return [useSyncExternalStore(subscribe, read), write];
  };
}
