import { Link } from "@croft/ui";
import { createLink } from "@tanstack/react-router";

/**
 * Router-aware `@croft/ui` Link with type-checked `to` and `params`.
 */
export const AppLink = createLink(Link);
