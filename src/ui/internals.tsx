import { createContext, useRef, useState, type ComponentProps } from "react";

/**
 * Leaves out the browser's own checks: they run first and would hide the messages of the `Form`
 * schema. The name comes from `Field`.
 */
export type SchemaChecked<P> = Omit<
  P,
  "name" | "required" | "pattern" | "min" | "max" | "step" | "minLength" | "maxLength"
>;

/** Base UI also takes a function for `className`; ours take text. */
export type StringClassName<P> = Omit<P, "className"> & { readonly className?: string | undefined };

/** Whether the surrounding `Form` is saving. */
export const FormPending = createContext(false);

/** Keeps the surrounding `Dialog` open, so a failed save still has its input. Returns the release. */
export const HoldDialogOpen = createContext<() => () => void>(() => () => {});

/** A `render` for modal popups, so a second Enter during the exit motion cannot act again. */
export function inertWhileClosing(
  props: ComponentProps<"div">,
  { open }: { readonly open: boolean },
) {
  return <div {...props} inert={!open} />;
}

/** Runs one action at a time and remembers how the last one ended. Failures are logged, not thrown. */
export function useAttempt() {
  const [status, setStatus] = useState<"idle" | "pending" | "failed">("idle");
  // A second click can arrive before React has rendered the first.
  const running = useRef(false);

  /** Resolves to whether `action` succeeded. */
  const run = async (action: () => void | Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setStatus("pending");
    try {
      await action();
      setStatus("idle");
      return true;
    } catch (error) {
      console.error(error);
      setStatus("failed");
      return false;
    } finally {
      running.current = false;
    }
  };

  return { status, run, reset: () => setStatus("idle") };
}

export function CheckIcon() {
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
