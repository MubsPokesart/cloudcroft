import { createLink } from "@tanstack/react-router";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "./cn.ts";

export const linkVariants = cva(
  "rounded-sm font-medium underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
  {
    variants: {
      tone: {
        accent: "text-content-accent underline decoration-border-strong hover:decoration-current",
        muted:
          "text-content-secondary no-underline hover:text-content-primary hover:underline data-active:text-content-primary",
        plain: "text-content-primary no-underline hover:underline",
      },
    },
    defaultVariants: { tone: "accent" },
  },
);

export type LinkProps = ComponentProps<"a"> & VariantProps<typeof linkVariants>;

/** A link to another site. For a page of this app, use `AppLink`. */
export function Link({ className, tone, children, ...props }: LinkProps) {
  return (
    <a data-slot="link" className={cn(linkVariants({ tone }), className)} {...props}>
      {children}
    </a>
  );
}

/** A link to a page of this app; `to` only accepts pages that exist. */
export const AppLink = createLink(Link);
