import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

function readTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable (private mode); the in-memory class still applies.
  }
  for (const listener of listeners) {
    listener();
  }
}

/**
 * Current theme (set before paint by index.html) plus a toggle shared by every subscriber.
 */
export function useTheme(): readonly [Theme, () => void] {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => "light");
  const toggle = (): void => applyTheme(theme === "dark" ? "light" : "dark");
  return [theme, toggle] as const;
}
