import { Field as BaseField } from "@base-ui/react/field";
import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { fieldErrorClassName } from "./field.tsx";

export interface ToggleProps {
  /** The label. */
  readonly children: ReactNode;
  /** Must match a boolean key of the schema when used inside a `Form`. */
  readonly name?: string;
  readonly checked?: boolean;
  readonly defaultChecked?: boolean;
  readonly onCheckedChange?: (checked: boolean) => void;
  readonly disabled?: boolean;
  readonly className?: string;
}

export interface ToggleFieldProps {
  readonly control: ReactNode;
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/** Layout shared by `Checkbox` and `Switch`: control and label are one click target. */
export function ToggleField({ control, children, className }: ToggleFieldProps) {
  return (
    <BaseField.Root className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex min-h-6 items-center text-sm pointer-coarse:min-h-11 text-content-primary has-data-disabled:opacity-50">
        {control}
        {/* Beside the control, not around it: the test DOM clicks twice through a wrapping label. */}
        <BaseField.Label className="py-0.5 pl-2.5 select-none pointer-coarse:py-3">
          {children}
        </BaseField.Label>
      </div>
      <BaseField.Error className={fieldErrorClassName} />
    </BaseField.Root>
  );
}
