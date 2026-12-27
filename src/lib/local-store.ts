import { useSyncExternalStore } from "react";
import type { z } from "zod";

/**
 * Data kept in this browser: one choice, such as a theme, or a whole list. Call it once at the top of
 * a file. It returns a hook that stays in step across components and tabs:
 *
 *     const useTasks = createLocalStore("tasks", z.array(task), []);
 *     const [tasks, updateTasks] = useTasks();
 *     const kept = updateTasks((current) => [...current, added]);
 *
 * `kept` is false when the browser refused to store it, because it is full or blocks storage. The
 * change then lasts until the page closes, so say so if it matters.
 */
export function createLocalStore<S extends z.ZodType>(
  key: string,
  schema: S,
  fallback: z.output<S>,
) {
  type Value = z.output<S>;
  const listeners = new Set<() => void>();
  let text: string | null = null;
  let value: Value = fallback;
  let isReadable = true;

  function parse(stored: string): void {
    try {
      const parsed = schema.safeParse(JSON.parse(stored));
      isReadable = parsed.success;
      value = parsed.success ? parsed.data : fallback;
    } catch {
      isReadable = false;
      value = fallback;
    }
  }

  function read(): Value {
    let stored = text;
    try {
      stored = localStorage.getItem(key);
    } catch {
      // Storage is blocked: go on with what this page has.
    }
    if (stored !== text) {
      text = stored;
      isReadable = true;
      if (stored === null) value = fallback;
      else parse(stored);
    }
    return value;
  }

  /** `change` gets the newest value, also when another tab just saved one. */
  function update(change: (current: Value) => Value): boolean {
    const next = change(read());
    const nextText = JSON.stringify(next);
    let isKept = true;
    try {
      // Never write over something we could not read; it may be someone's only copy.
      if (!isReadable && text !== null) localStorage.setItem(`${key}.unreadable`, text);
      localStorage.setItem(key, nextText);
      text = nextText;
      isReadable = true;
    } catch {
      isKept = false;
    }
    value = next;
    for (const listener of listeners) listener();
    return isKept;
  }

  function subscribe(listener: () => void): () => void {
    listeners.add(listener);
    addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      removeEventListener("storage", listener);
    };
  }

  return function useLocalStore() {
    return [useSyncExternalStore(subscribe, read), update] as const;
  };
}
