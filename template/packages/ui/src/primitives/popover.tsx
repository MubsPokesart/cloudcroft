import { Popover as BasePopover } from "@base-ui/react/popover";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import type { StringClassName } from "../lib/types.ts";
import { buttonVariants, type ButtonVariantProps } from "./button.tsx";

export const Popover = BasePopover.Root;

export type PopoverTriggerProps = StringClassName<ComponentProps<typeof BasePopover.Trigger>> &
  ButtonVariantProps;

export function PopoverTrigger({
  className,
  variant = "secondary",
  size,
  ...props
}: PopoverTriggerProps) {
  return (
    <BasePopover.Trigger className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export interface PopoverContentProps {
  readonly title?: ReactNode;
  readonly children?: ReactNode;
  readonly side?: "top" | "bottom" | "left" | "right";
  readonly align?: "start" | "center" | "end";
  readonly className?: string;
}

export function PopoverContent({
  title,
  children,
  side = "bottom",
  align = "center",
  className,
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner className="z-50" side={side} align={align} sideOffset={8}>
        <BasePopover.Popup
          data-slot="popover"
          className={cn(
            "popup-motion flex max-w-xs flex-col gap-2 rounded-lg border border-border-subtle bg-surface-elevated p-4 text-sm text-content-primary shadow-elevated outline-none",
            className,
          )}
        >
          {title === undefined ? null : (
            <BasePopover.Title className="font-semibold">{title}</BasePopover.Title>
          )}
          {children}
        </BasePopover.Popup>
      </BasePopover.Positioner>
    </BasePopover.Portal>
  );
}
