import { useEffect, useSyncExternalStore } from "react";
import { z } from "zod";
import { createLocalStore } from "./local-store.ts";

export type Theme = "light" | "dark";

/** `null` follows the system. index.html reads the same key before the first paint. */
const useSavedTheme = createLocalStore("theme", z.enum(["light", "dark"]).nullable(), null);

const systemDark = matchMedia("(prefers-color-scheme: dark)");

function subscribeToSystem(listener: () => void): () => void {
  systemDark.addEventListener("change", listener);
  return () => systemDark.removeEventListener("change", listener);
}

export function useTheme(): readonly [Theme, () => void] {
  const [saved, save] = useSavedTheme();
  const system = useSyncExternalStore(subscribeToSystem, () =>
    systemDark.matches ? "dark" : "light",
  );
  const theme = saved ?? system;
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return [theme, () => save(() => (theme === "dark" ? "light" : "dark"))];
}
