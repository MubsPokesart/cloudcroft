import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

export const linkVariants = cva(
  "rounded-sm font-medium underline-offset-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
  {
    variants: {
      tone: {
        accent: "text-content-accent underline decoration-border-strong hover:decoration-current",
        muted: "text-content-secondary no-underline hover:text-content-primary hover:underline",
        plain: "text-content-primary no-underline hover:underline",
      },
    },
    defaultVariants: { tone: "accent" },
  },
);

export type LinkProps = ComponentProps<"a"> & VariantProps<typeof linkVariants>;

/**
 * Styled anchor. Wrap with TanStack Router's `createLink` in apps for typed client-side navigation.
 */
export function Link({ className, tone, children, ...props }: LinkProps) {
  return (
    <a data-slot="link" className={cn(linkVariants({ tone }), className)} {...props}>
      {children}
    </a>
  );
}
