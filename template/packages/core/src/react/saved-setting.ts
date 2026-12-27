import { useSyncExternalStore } from "react";
import type { $ZodType, output } from "zod/v4/core";
import { parseJson } from "../schema/boundary.ts";

export interface SavedSettingOptions<S extends $ZodType> {
  readonly key: string;
  readonly schema: S;
  /** Used until something is saved, and whenever the stored text is missing or invalid. */
  readonly fallback: output<S>;
}

export interface SavedSetting<T> {
  readonly read: () => T;
  /** Returns `false` when the browser refused to store it; the value then lasts until the page reloads. */
  readonly write: (value: T) => boolean;
  readonly subscribe: (listener: () => void) => () => void;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

/**
 * A value kept in this browser as JSON under `key` and checked by `schema` on every read. Create it
 * once at module level, then read it with `useSavedSetting`. Writing an invalid value throws.
 */
export function createSavedSetting<S extends $ZodType>({
  key,
  schema,
  fallback,
}: SavedSettingOptions<S>): SavedSetting<output<S>> {
  type Entry = { readonly text: string | null; readonly value: output<S> };

  const listeners = new Set<() => void>();

  /** `value` as it will read back once stored. */
  function encode(value: output<S>): { readonly text: string; readonly value: output<S> } {
    const text = JSON.stringify(value);
    const reread = parseJson(`saved setting "${key}"`, schema, text);
    if (!reread.ok) throw reread.error;
    return { text, value: reread.value };
  }

  const initial = encode(fallback).value;

  function decode(text: string | null): output<S> {
    if (text === null) return initial;
    const parsed = parseJson(`saved setting "${key}"`, schema, text);
    return parsed.ok ? parsed.value : initial;
  }

  // The value for the text now in storage: read from it, or refused by it and kept for this page.
  let current: Entry = { text: null, value: initial };

  function notify(): void {
    for (const listener of listeners) listener();
  }

  function onStorage(event: StorageEvent): void {
    // A null key means another tab cleared all storage.
    if (event.key === key || event.key === null) notify();
  }

  return {
    read: () => {
      const text = readStorage(key);
      if (text !== current.text) current = { text, value: decode(text) };
      return current.value;
    },
    write: (value) => {
      const next = encode(value);
      const stored = writeStorage(key, next.text);
      current = stored ? next : { text: readStorage(key), value: next.value };
      notify();
      return stored;
    },
    subscribe: (listener) => {
      if (listeners.size === 0) addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) removeEventListener("storage", onStorage);
      };
    },
  };
}

/**
 * The current value of a saved setting and its `write`, kept in step across components and tabs.
 */
export function useSavedSetting<T>(
  setting: SavedSetting<T>,
): readonly [value: T, save: (value: T) => boolean] {
  return [useSyncExternalStore(setting.subscribe, setting.read), setting.write];
}
