import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "../lib/cn.ts";

export interface SelectOption<V extends string> {
  readonly label: string;
  readonly value: V;
  readonly disabled?: boolean;
}

export interface SelectProps<V extends string> {
  readonly options: readonly SelectOption<V>[];
  readonly label?: string;
  readonly placeholder?: string;
  readonly value?: V | null;
  readonly defaultValue?: V | null;
  readonly onValueChange?: (value: V | null) => void;
  readonly disabled?: boolean;
  readonly name?: string;
  readonly className?: string;
}

function ChevronIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d="M11 10H5l3 3.5zm0-4H5l3-3.5z" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      width="14"
      height="14"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="m2.5 8.5 4 4 7-9" />
    </svg>
  );
}

export function Select<V extends string>({
  options,
  label,
  placeholder = "Select…",
  value,
  defaultValue,
  onValueChange,
  disabled,
  name,
  className,
}: SelectProps<V>) {
  return (
    <BaseSelect.Root<V>
      items={options}
      {...(value === undefined ? {} : { value })}
      {...(defaultValue === undefined ? {} : { defaultValue })}
      {...(onValueChange ? { onValueChange: (next: V | null) => onValueChange(next) } : {})}
      disabled={disabled}
      name={name}
    >
      <div data-slot="select" className={cn("flex flex-col gap-1.5", className)}>
        {label === undefined ? null : (
          <BaseSelect.Label className="text-sm font-medium text-content-primary">
            {label}
          </BaseSelect.Label>
        )}
        <BaseSelect.Trigger className="pressable flex h-10 min-w-40 items-center justify-between gap-3 rounded-md border border-border-strong bg-surface-elevated px-3 text-sm text-content-primary outline-none select-none hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus-ring data-disabled:cursor-not-allowed data-disabled:opacity-50">
          <BaseSelect.Value
            className="truncate data-placeholder:text-content-tertiary"
            placeholder={placeholder}
          />
          <BaseSelect.Icon className="text-content-secondary">
            <ChevronIcon />
          </BaseSelect.Icon>
        </BaseSelect.Trigger>
      </div>
      <BaseSelect.Portal>
        <BaseSelect.Positioner className="z-50 outline-none select-none" sideOffset={6}>
          <BaseSelect.Popup className="popup-motion min-w-(--anchor-width) rounded-lg border border-border-subtle bg-surface-elevated p-1 text-content-primary shadow-elevated outline-none">
            <BaseSelect.List className="max-h-(--available-height) overflow-y-auto">
              {options.map((option) => (
                <BaseSelect.Item
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled}
                  className="grid cursor-default grid-cols-[1rem_1fr] items-center gap-2 rounded-md py-1.5 pr-4 pl-2 text-sm outline-none select-none data-disabled:opacity-50 data-highlighted:bg-surface-muted"
                >
                  <BaseSelect.ItemIndicator className="col-start-1 text-content-accent">
                    <CheckIcon />
                  </BaseSelect.ItemIndicator>
                  <BaseSelect.ItemText className="col-start-2">{option.label}</BaseSelect.ItemText>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
