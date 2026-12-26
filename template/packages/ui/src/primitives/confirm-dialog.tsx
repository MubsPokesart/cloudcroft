import { AlertDialog } from "@base-ui/react/alert-dialog";
import type { ReactNode } from "react";
import { useAttempt } from "../lib/use-attempt.ts";
import { Button, buttonVariants } from "./button.tsx";
import { fieldErrorClassName } from "./field.tsx";

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: ReactNode;
  /** What will be lost, and whether it can be undone. */
  readonly description: ReactNode;
  /** Names the action, such as "Delete project". */
  readonly confirmLabel: string;
  /** Return the promise: the dialog waits for it, closes on success and stays open on failure. */
  readonly onConfirm: () => void | Promise<void>;
}

/**
 * Asks before a destructive action. Focus starts on Cancel, and the action cannot run twice or be
 * dismissed while it is running.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
}: ConfirmDialogProps) {
  const { status, run, reset } = useAttempt();
  const pending = status === "pending";

  const changeOpen = (next: boolean): void => {
    if (pending) return;
    reset();
    onOpenChange(next);
  };

  const confirm = async (): Promise<void> => {
    if (await run(onConfirm)) onOpenChange(false);
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => changeOpen(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fade-motion fixed inset-0 z-40 bg-surface-overlay" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center p-4">
          <AlertDialog.Popup
            data-slot="confirm-dialog"
            className="modal-motion flex w-full max-w-md flex-col gap-4 rounded-xl border border-border-subtle bg-surface-elevated p-6 text-content-primary shadow-elevated outline-none"
          >
            <div className="flex flex-col gap-1.5">
              <AlertDialog.Title className="text-lg font-semibold wrap-anywhere">
                {title}
              </AlertDialog.Title>
              <AlertDialog.Description className="text-sm text-content-secondary wrap-anywhere">
                {description}
              </AlertDialog.Description>
            </div>
            {status === "failed" ? (
              <p role="alert" className={fieldErrorClassName}>
                That did not go through. Try again.
              </p>
            ) : null}
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialog.Close
                disabled={pending}
                className={buttonVariants({ variant: "secondary" })}
              >
                Cancel
              </AlertDialog.Close>
              <Button
                variant="danger"
                disabled={pending}
                focusableWhenDisabled
                onClick={() => void confirm()}
              >
                {confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
