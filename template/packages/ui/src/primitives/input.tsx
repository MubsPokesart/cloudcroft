import { Input as BaseInput } from "@base-ui/react/input";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import type { StringClassName } from "../lib/types.ts";

export const fieldClassName =
  "w-full rounded-md border border-border-strong bg-surface-elevated px-3 text-sm text-content-primary placeholder:text-content-tertiary outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-border-danger";

export type InputProps = StringClassName<ComponentProps<typeof BaseInput>>;

export function Input({ className, ...props }: InputProps) {
  return (
    <BaseInput data-slot="input" className={cn(fieldClassName, "h-10", className)} {...props} />
  );
}
