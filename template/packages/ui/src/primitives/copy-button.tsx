import { useTimeout } from "@croft/core/react";
import { useRef, useState } from "react";
import { Button, type ButtonProps } from "./button.tsx";

const RESULT_MS = 2000;

export type CopyButtonProps = Omit<ButtonProps, "onClick" | "type" | "value"> & {
  /** The text to put on the clipboard. */
  readonly value: string;
};

/**
 * Copies `value` and says what happened, including when the browser refuses (no permission, or a
 * page not served over HTTPS).
 */
export function CopyButton({
  value,
  children = "Copy",
  variant = "secondary",
  ...props
}: CopyButtonProps) {
  const copying = useRef(false);
  const [result, setResult] = useState<{ readonly value: string; readonly text: string } | null>(
    null,
  );
  useTimeout(() => setResult(null), result === null ? null : RESULT_MS);
  // A list may give this button another value, which has not been copied.
  const resultText = result?.value === value ? result.text : null;

  const copy = async (): Promise<void> => {
    if (copying.current) return;
    copying.current = true;
    setResult(null);
    try {
      await navigator.clipboard.writeText(value);
      setResult({ value, text: "Copied" });
    } catch {
      setResult({ value, text: "Could not copy" });
    }
    copying.current = false;
  };

  return (
    <>
      <Button variant={variant} onClick={() => void copy()} {...props}>
        {resultText ?? children}
      </Button>
      <output className="sr-only">{resultText}</output>
    </>
  );
}
