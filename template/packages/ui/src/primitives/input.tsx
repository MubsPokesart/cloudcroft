import { Input as BaseInput } from "@base-ui/react/input";
import { useContext, type ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { FormPending } from "../lib/pending.ts";
import type { SchemaChecked, StringClassName } from "../lib/types.ts";

export const fieldClassName =
  "w-full rounded-md border border-border-strong bg-surface-elevated px-3 text-sm text-content-primary placeholder:text-content-tertiary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-border-danger";

export type InputProps = SchemaChecked<StringClassName<ComponentProps<typeof BaseInput>>>;

export function Input({ className, readOnly = false, ...props }: InputProps) {
  const saving = useContext(FormPending);
  return (
    <BaseInput
      data-slot="input"
      className={cn(fieldClassName, "h-10 pointer-coarse:min-h-11", className)}
      readOnly={readOnly || saving}
      {...props}
    />
  );
}
