import { Field as BaseField } from "@base-ui/react/field";
import { useContext, type ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { FormPending } from "../lib/pending.ts";
import { fieldClassName } from "./input.tsx";

export type TextareaProps = ComponentProps<"textarea">;

export function Textarea({ className, rows = 4, readOnly = false, ...props }: TextareaProps) {
  const saving = useContext(FormPending);
  return (
    <BaseField.Control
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
