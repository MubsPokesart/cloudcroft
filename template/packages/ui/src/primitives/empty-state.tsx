import type { ReactNode } from "react";
import { cn } from "../lib/cn.ts";

export interface EmptyStateProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly icon?: ReactNode;
  readonly action?: ReactNode;
  readonly className?: string;
}

export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-dashed border-border-strong px-6 py-10 text-center",
        className,
      )}
    >
      {icon === undefined ? null : (
        <div className="text-content-tertiary" aria-hidden="true">
          {icon}
        </div>
      )}
      <p className="text-base font-semibold text-content-primary text-balance wrap-anywhere">
        {title}
      </p>
      {description === undefined ? null : (
        <p className="prose text-sm text-content-secondary text-pretty wrap-anywhere">
          {description}
        </p>
      )}
      {action === undefined ? null : <div className="pt-1">{action}</div>}
    </div>
  );
}
