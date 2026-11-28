import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";

export type LinkProps = ComponentProps<"a">;

/**
 * Styled anchor. Wrap with TanStack Router's `createLink` in apps for typed client-side navigation.
 */
export function Link({ className, ...props }: LinkProps) {
  return (
    <a
      data-slot="link"
      className={cn(
        "rounded-sm font-medium text-content-accent underline decoration-border-strong underline-offset-4 outline-none hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
        className,
      )}
      {...props}
    />
  );
}
