import { Input as BaseInput } from "@base-ui/react/input";
import { useContext, type ComponentProps } from "react";
import { cn } from "./cn.ts";
import { FormPending } from "./internals.tsx";
import type { SchemaChecked, StringClassName } from "./internals.tsx";

export const fieldClassName =
  "w-full rounded-md border border-border-strong bg-surface-elevated px-3 text-sm pointer-coarse:text-base text-content-primary placeholder:text-content-secondary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-border-danger";

export type InputProps = Omit<
  SchemaChecked<StringClassName<ComponentProps<typeof BaseInput>>>,
  "type"
> & {
  /**
   * No `number`, `email` or `url`: the browser would answer before the schema, and refuses 4.50.
   * Set `inputMode` for the phone keyboard. A half-typed date is the exception: the browser reports
   * it first, because the form would only see an empty field.
   */
  readonly type?: "text" | "password" | "search" | "tel" | "date" | "time" | "datetime-local";
};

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
