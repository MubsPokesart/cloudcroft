import { Field as BaseField } from "@base-ui/react/field";
import { useContext, type ComponentProps } from "react";
import { cn } from "./cn.ts";
import { FormPending } from "./internals.tsx";
import type { SchemaChecked } from "./internals.tsx";
import { fieldClassName } from "./input.tsx";

export type TextareaProps = SchemaChecked<ComponentProps<"textarea">>;

export function Textarea({
  id,
  disabled,
  className,
  rows = 4,
  readOnly = false,
  ...props
}: TextareaProps) {
  const saving = useContext(FormPending);
  return (
    <BaseField.Control
      id={id}
      disabled={disabled}
      render={
        <textarea
          data-slot="textarea"
          rows={rows}
          readOnly={readOnly || saving}
          className={cn(fieldClassName, "min-h-20 resize-y py-2 leading-relaxed", className)}
          {...props}
        />
      }
    />
  );
}
