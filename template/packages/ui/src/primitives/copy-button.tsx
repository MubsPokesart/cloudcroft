import { useTimeout } from "@croft/core/react";
import { useState } from "react";
import { Button, type ButtonProps } from "./button.tsx";

const RESULT_MS = 2000;
const RESULT_TEXT = { copied: "Copied", failed: "Could not copy" } as const;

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
  const [result, setResult] = useState<keyof typeof RESULT_TEXT | null>(null);
  useTimeout(() => setResult(null), result === null ? null : RESULT_MS);

  const copy = async (): Promise<void> => {
    setResult(null);
    try {
      await navigator.clipboard.writeText(value);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  };

  return (
    <>
      <Button variant={variant} onClick={() => void copy()} {...props}>
        {result === null ? children : RESULT_TEXT[result]}
      </Button>
      <output className="sr-only">{result === null ? "" : RESULT_TEXT[result]}</output>
    </>
  );
}
