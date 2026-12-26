import { createSavedSetting, useExternalSyncEffect, useSavedSetting } from "@croft/core/react";
import { useSyncExternalStore } from "react";
import { z } from "zod/mini";

const themeSchema = z.enum(["light", "dark"]);
export type Theme = z.output<typeof themeSchema>;

/** `null` follows the system. `index.html` reads the same key before the first paint. */
const savedTheme = createSavedSetting({
  key: "theme",
  schema: z.nullable(themeSchema),
  fallback: null,
});

const systemDark = matchMedia("(prefers-color-scheme: dark)");

function subscribeToSystem(listener: () => void): () => void {
  systemDark.addEventListener("change", listener);
  return () => systemDark.removeEventListener("change", listener);
}

/** The current theme, applied to the page, and a toggle that remembers the choice. */
export function useTheme(): readonly [Theme, () => void] {
  const [saved, save] = useSavedSetting(savedTheme);
  const systemTheme = useSyncExternalStore(subscribeToSystem, () =>
    systemDark.matches ? "dark" : "light",
  );
  const theme = saved ?? systemTheme;
  useExternalSyncEffect(theme, (current) => {
    document.documentElement.classList.toggle("dark", current === "dark");
  });
  return [theme, () => save(theme === "dark" ? "light" : "dark")];
}
