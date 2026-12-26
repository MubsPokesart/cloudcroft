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
  const [status, setStatus] = useState<"idle" | "copying" | keyof typeof RESULT_TEXT>("idle");
  const resultText = status === "idle" || status === "copying" ? null : RESULT_TEXT[status];
  useTimeout(() => setStatus("idle"), resultText === null ? null : RESULT_MS);

  const copy = async (): Promise<void> => {
    if (status === "copying") return;
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(value);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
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
