import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { useContext, useRef, type ComponentProps, type ReactNode } from "react";
import { cn } from "../lib/cn.ts";
import { inertWhileClosing } from "../lib/inert-while-closing.tsx";
import { FormPending, HoldDialogOpen } from "../lib/pending.ts";
import type { StringClassName } from "../lib/types.ts";
import { buttonVariants, type ButtonVariantProps } from "./button.tsx";

export type DialogProps = BaseDialog.Root.Props;

/**
 * Cannot be dismissed while a `Form` inside it is saving. To close it once saved, control `open` and
 * set it to `false` in `onSubmit`.
 */
export function Dialog({ onOpenChange, ...props }: DialogProps) {
  const savingForms = useRef(0);
  const holdOpen = () => {
    savingForms.current += 1;
    return () => {
      savingForms.current -= 1;
    };
  };
  return (
    <HoldDialogOpen value={holdOpen}>
      <BaseDialog.Root
        {...props}
        onOpenChange={(open, details) => {
          if (!open && savingForms.current > 0) details.cancel();
          else onOpenChange?.(open, details);
        }}
      />
    </HoldDialogOpen>
  );
}

export type DialogTriggerProps = StringClassName<ComponentProps<typeof BaseDialog.Trigger>> &
  ButtonVariantProps;

export function DialogTrigger({ className, variant, size, ...props }: DialogTriggerProps) {
  return (
    <BaseDialog.Trigger className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}

export interface DialogContentProps {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly children?: ReactNode;
  readonly className?: string;
}

export function DialogContent({ title, description, children, className }: DialogContentProps) {
  return (
    <BaseDialog.Portal>
      <BaseDialog.Backdrop className="fade-motion fixed inset-0 z-40 bg-surface-overlay" />
      <BaseDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
        <BaseDialog.Popup
          data-slot="dialog"
          render={inertWhileClosing}
          // React passes a submit from here on to a form that renders this dialog.
          onSubmit={(event) => event.stopPropagation()}
          className={cn(
            "modal-motion flex w-full max-w-md flex-col gap-4 rounded-xl border border-border-subtle bg-surface-elevated p-6 text-content-primary shadow-elevated outline-none",
            className,
          )}
        >
          <div className="flex flex-col gap-1.5">
            <BaseDialog.Title className="text-lg font-semibold">{title}</BaseDialog.Title>
            {description === undefined ? null : (
              <BaseDialog.Description className="text-sm text-content-secondary">
                {description}
              </BaseDialog.Description>
            )}
          </div>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Viewport>
    </BaseDialog.Portal>
  );
}

export type DialogCloseProps = StringClassName<ComponentProps<typeof BaseDialog.Close>> &
  ButtonVariantProps;

export function DialogClose({
  className,
  variant = "secondary",
  size,
  disabled = false,
  ...props
}: DialogCloseProps) {
  const saving = useContext(FormPending);
  return (
    <BaseDialog.Close
      disabled={disabled || saving}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}
