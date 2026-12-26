import { Field as BaseField } from "@base-ui/react/field";
import type { ComponentProps } from "react";
import { cn } from "../lib/cn.ts";
import { fieldClassName } from "./input.tsx";

export type TextareaProps = ComponentProps<"textarea">;

export function Textarea({ className, rows = 4, ...props }: TextareaProps) {
  return (
    <BaseField.Control
      render={
        <textarea
          data-slot="textarea"
          rows={rows}
          className={cn(fieldClassName, "min-h-20 resize-y py-2 leading-relaxed", className)}
          {...props}
        />
      }
    />
  );
}
