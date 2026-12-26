import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckIcon } from "../lib/check-icon.tsx";
import { ToggleField, type ToggleProps } from "./toggle-field.tsx";

/** A yes/no answer that takes effect when a form is submitted. Its children are the label. */
export function Checkbox({ children, className, ...props }: ToggleProps) {
  return (
    <ToggleField
      className={className}
      control={
        <BaseCheckbox.Root
          data-slot="checkbox"
          className="grid size-4.5 shrink-0 place-items-center rounded-sm border border-content-tertiary bg-surface-elevated text-content-on-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring aria-invalid:border-border-danger data-checked:border-surface-accent data-checked:bg-surface-accent"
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
