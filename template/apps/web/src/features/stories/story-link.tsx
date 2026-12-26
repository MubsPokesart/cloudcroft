import { createSavedSetting, useSavedSetting } from "@croft/core/react";
import { Link, Switch, toast } from "@croft/ui";
import { z } from "zod/mini";

const opensNewTab = createSavedSetting({
  key: "stories-open-new-tab",
  schema: z.boolean(),
  fallback: false,
});

export function NewTabSwitch() {
  const [newTab, saveNewTab] = useSavedSetting(opensNewTab);
  const change = (next: boolean): void => {
    if (!saveNewTab(next)) {
      toast({
        title: "This browser is blocking storage",
        description: "Your choice lasts until you reload or close this page.",
      });
    }
  };
  return (
    <Switch checked={newTab} onCheckedChange={(next) => change(next)}>
      Open stories in a new tab
    </Switch>
  );
}

export function StoryLink({ title, url }: { readonly title: string; readonly url: string }) {
  const [newTab] = useSavedSetting(opensNewTab);
  return (
    <Link
      href={url}
      tone="plain"
      className="wrap-anywhere"
      {...(newTab ? { target: "_blank", rel: "noreferrer" } : {})}
    >
      {title}
    </Link>
  );
}
