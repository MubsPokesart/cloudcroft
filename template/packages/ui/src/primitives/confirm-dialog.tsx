import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef, type ReactNode, type RefObject } from "react";
import { inertWhileClosing } from "../lib/inert-while-closing.tsx";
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
  /**
   * Where focus goes on success if confirming removes the button that opened this. If it removes a
   * list row at once, render the dialog outside that row, or the dialog goes with it.
   */
  readonly focusAfterConfirm?: RefObject<HTMLElement | null>;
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
  focusAfterConfirm,
}: ConfirmDialogProps) {
  const { status, run, reset } = useAttempt();
  const confirmed = useRef(false);
  const pending = status === "pending";

  const changeOpen = (next: boolean): void => {
    if (pending) return;
    reset();
    confirmed.current = false;
    onOpenChange(next);
  };

  const confirm = async (): Promise<void> => {
    confirmed.current = await run(onConfirm);
    if (confirmed.current) onOpenChange(false);
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => changeOpen(next)}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fade-motion fixed inset-0 z-40 bg-surface-overlay" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <AlertDialog.Popup
            data-slot="confirm-dialog"
            render={inertWhileClosing}
            finalFocus={() => (confirmed.current && focusAfterConfirm?.current) || true}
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
