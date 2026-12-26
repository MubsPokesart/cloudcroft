import { Menu as BaseMenu } from "@base-ui/react/menu";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import type { StringClassName } from "../lib/types.ts";
import { buttonVariants, type ButtonVariantProps } from "./button.tsx";

/** A list of actions behind a button: `Menu` > `MenuTrigger` + `MenuContent` > `MenuItem`. */
export const Menu = BaseMenu.Root;

export type MenuTriggerProps = StringClassName<ComponentProps<typeof BaseMenu.Trigger>> &
  ButtonVariantProps;

export function MenuTrigger({
  className,
  variant = "secondary",
  size,
  ...props
}: MenuTriggerProps) {
  return (
    <BaseMenu.Trigger className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export interface MenuContentProps {
  readonly children: ReactNode;
  readonly align?: "start" | "center" | "end";
}

export function MenuContent({ children, align = "end" }: MenuContentProps) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner className="z-50 outline-none" align={align} sideOffset={6}>
        <BaseMenu.Popup
          data-slot="menu"
          className="popup-motion max-h-(--available-height) min-w-40 overflow-y-auto rounded-lg border border-border-subtle bg-surface-elevated p-1 text-content-primary shadow-elevated outline-none"
        >
          {children}
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

export interface MenuItemProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
  /** `danger` for actions that remove something; pair it with a `ConfirmDialog`. */
  readonly tone?: "plain" | "danger";
  readonly disabled?: boolean;
}

export function MenuItem({ children, onClick, tone = "plain", disabled = false }: MenuItemProps) {
  return (
    <BaseMenu.Item
      disabled={disabled}
      onClick={() => onClick()}
      className={cn(
        "flex cursor-default pointer-coarse:min-h-11 items-center gap-2 rounded-md px-2.5 py-1.5 text-sm outline-none select-none data-disabled:opacity-50 data-highlighted:bg-surface-muted",
        tone === "danger" && "text-content-danger",
      )}
    >
      {children}
    </BaseMenu.Item>
  );
}
