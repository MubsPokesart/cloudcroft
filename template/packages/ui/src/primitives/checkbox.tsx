import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { useContext } from "react";
import { CheckIcon } from "../lib/check-icon.tsx";
import { FormPending } from "../lib/pending.ts";
import { ToggleField, type ToggleProps } from "./toggle-field.tsx";

/** A yes/no answer that takes effect when a form is submitted. Its children are the label. */
export function Checkbox({ children, className, ...props }: ToggleProps) {
  const saving = useContext(FormPending);
  return (
    <ToggleField
      className={className}
      control={
        <BaseCheckbox.Root
          data-slot="checkbox"
          className="grid size-4.5 shrink-0 place-items-center rounded-sm border border-content-tertiary bg-surface-elevated text-content-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-border-danger data-checked:border-surface-accent data-checked:bg-surface-accent"
          readOnly={saving}
          {...props}
        >
          <BaseCheckbox.Indicator>
            <CheckIcon />
          </BaseCheckbox.Indicator>
        </BaseCheckbox.Root>
      }
    >
      {children}
    </ToggleField>
  );
}
