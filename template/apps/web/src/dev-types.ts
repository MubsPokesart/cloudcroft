import type { AnyRoute } from "@tanstack/react-router";

export interface DevLink {
  readonly href: string;
  readonly label: string;
}

export interface DevRegistry {
  readonly routes: readonly AnyRoute[];
  readonly links: readonly DevLink[];
}
