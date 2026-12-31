import { Toast as BaseToast } from "@base-ui/react/toast";
import { buttonVariants } from "./button.tsx";

const toastManager = BaseToast.createToastManager();

export type ToastType = "default" | "success" | "error";

export interface ToastOptions {
  readonly title: string;
  readonly description?: string;
  readonly type?: ToastType;
  readonly timeoutMs?: number;
}

/**
 * Shows a toast through the single app-wide `<Toaster />`. Returns the toast id.
 */
export function toast({
  title,
  description,
  type = "default",
  timeoutMs = 5000,
}: ToastOptions): string {
  return toastManager.add({
    title,
    type,
    timeout: timeoutMs,
    ...(description === undefined ? {} : { description }),
  });
}

function ToastList() {
  const { toasts } = BaseToast.useToastManager();
  return toasts.map((item) => (
    <BaseToast.Root
      key={item.id}
      toast={item}
      className="modal-motion absolute right-0 bottom-0 w-full origin-bottom rounded-lg border border-border-subtle bg-surface-elevated p-4 text-content-primary shadow-elevated select-none data-[type=error]:border-border-danger z-[calc(10-var(--toast-index))] [transform:translateY(calc(var(--toast-index)*-0.75rem))_scale(calc(1-var(--toast-index)*0.05))]"
    >
      <BaseToast.Content className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <BaseToast.Title className="text-sm font-semibold" />
          <BaseToast.Description className="text-sm text-content-secondary" />
        </div>
        <BaseToast.Close
          aria-label="Dismiss notification"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          ✕
        </BaseToast.Close>
      </BaseToast.Content>
    </BaseToast.Root>
  ));
}

/**
 * Mount exactly once at the app root. Trigger toasts anywhere with `toast()`.
 */
export function Toaster() {
  return (
    <BaseToast.Provider toastManager={toastManager} limit={3}>
      <BaseToast.Portal>
        <BaseToast.Viewport className="fixed right-4 bottom-4 z-50 w-[min(24rem,calc(100vw-2rem))]">
          <ToastList />
        </BaseToast.Viewport>
      </BaseToast.Portal>
    </BaseToast.Provider>
  );
}
