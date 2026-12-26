import { Field as BaseField } from "@base-ui/react/field";
import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";

export const fieldErrorClassName = "text-sm text-content-danger";

export interface FieldProps {
  /** Must match a key of the `Form` schema. */
  readonly name: string;
  readonly label: ReactNode;
  readonly hint?: ReactNode;
  /** Only for fields outside a `Form`; a `Form` shows its schema's messages by itself. */
  readonly error?: string | undefined;
  /** One `Input`, `Textarea` or `Select`. */
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * A labelled control. The label, hint and error are tied to the control for screen readers.
 */
export function Field({ name, label, hint, error, children, className }: FieldProps) {
  return (
    <BaseField.Root
      data-slot="field"
      name={name}
      invalid={error !== undefined}
      className={cn("flex flex-col gap-1.5", className)}
    >
      <BaseField.Label className="text-sm font-medium text-content-primary">
        {label}
      </BaseField.Label>
      {children}
      {hint === undefined ? null : (
        <BaseField.Description className="text-sm text-content-secondary">
          {hint}
        </BaseField.Description>
      )}
      {error === undefined ? (
        <BaseField.Error className={fieldErrorClassName} />
      ) : (
        <BaseField.Error match className={fieldErrorClassName}>
          {error}
        </BaseField.Error>
      )}
    </BaseField.Root>
  );
}
