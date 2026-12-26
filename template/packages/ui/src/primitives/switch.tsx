import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { useContext } from "react";
import { FormPending } from "../lib/pending.ts";
import { ToggleField, type ToggleProps } from "./toggle-field.tsx";

/** A setting that takes effect immediately. Its children are the label. */
export function Switch({ children, className, ...props }: ToggleProps) {
  const saving = useContext(FormPending);
  return (
    <ToggleField
      className={className}
      control={
        <BaseSwitch.Root
          data-slot="switch"
          className="inline-flex h-5.5 w-9 shrink-0 items-center rounded-full border border-transparent bg-content-tertiary p-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring data-checked:bg-surface-accent"
          readOnly={saving}
          {...props}
        >
          <BaseSwitch.Thumb className="switch-motion size-4 rounded-full border border-transparent bg-content-on-accent" />
        </BaseSwitch.Root>
      }
    >
      {children}
    </ToggleField>
  );
}
