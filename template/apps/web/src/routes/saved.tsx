import { createFileRoute } from "@tanstack/react-router";
import { SavedStories } from "../features/stories/index.ts";

export const Route = createFileRoute("/saved")({ component: SavedPage });

function SavedPage() {
  return <SavedStories />;
}
