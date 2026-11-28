import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, ReactNode } from "react";

export const TOOLTIP_OPEN_DELAY_MS = 500;

export interface TooltipProviderProps {
  readonly children?: ReactNode;
}

/**
 * Mount once at the app root. The first tooltip waits TOOLTIP_OPEN_DELAY_MS; adjacent tooltips
 * open instantly with 0ms motion while the group is warm.
 */
export function TooltipProvider({ children }: TooltipProviderProps) {
  return <BaseTooltip.Provider delay={TOOLTIP_OPEN_DELAY_MS}>{children}</BaseTooltip.Provider>;
}

export interface TooltipProps {
  readonly content: ReactNode;
  readonly children: ReactElement;
  readonly side?: "top" | "bottom" | "left" | "right";
}

export function Tooltip({ content, children, side = "top" }: TooltipProps) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner className="z-50" side={side} sideOffset={6}>
          <BaseTooltip.Popup
            data-slot="tooltip"
            className="tooltip-motion rounded-md bg-surface-inverse px-2 py-1 text-xs font-medium text-content-inverse shadow-elevated"
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}
