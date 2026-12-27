import { useSyncExternalStore } from "react";
import { z } from "zod";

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

const backupSchema = z.object({ data: z.record(z.string(), z.string()) });

export type Backup = z.output<typeof backupSchema>["data"];

/** Everything this browser holds for the app, as the text of a file. */
export function createBackup(): string {
  const data: Backup = {};
  for (const key of Object.keys(localStorage)) data[key] = localStorage.getItem(key) ?? "";
  return JSON.stringify({ data });
}

/** `undefined` if the text did not come from `createBackup`. */
export function readBackup(text: string): Backup | undefined {
  try {
    return backupSchema.safeParse(JSON.parse(text)).data?.data;
  } catch {
    return undefined;
  }
}

/** Puts a backup in place of what is here now: all of it, or none if it does not fit. */
export function restoreBackup(backup: Backup): void {
  const before = Object.keys(backup).map((key) => ({ key, value: localStorage.getItem(key) }));
  try {
    for (const [key, value] of Object.entries(backup)) localStorage.setItem(key, value);
  } catch (error) {
    // Make room first, so that what was here is sure to fit again.
    for (const { key } of before) localStorage.removeItem(key);
    for (const { key, value } of before) if (value !== null) localStorage.setItem(key, value);
    throw error;
  }
  dispatchEvent(new StorageEvent("storage"));
}
