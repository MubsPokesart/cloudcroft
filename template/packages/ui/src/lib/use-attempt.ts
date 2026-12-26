import { createLogger } from "@croft/core/logger";
import { useState } from "react";

const logger = createLogger("ui");

export interface Attempt {
  readonly status: "idle" | "pending" | "failed";
  /** Runs `action` unless one is already running. Resolves to whether it succeeded. */
  readonly run: (action: () => void | Promise<void>) => Promise<boolean>;
  readonly reset: () => void;
}

/** One action at a time, with the outcome of the last one. Failures are logged, not thrown. */
export function useAttempt(): Attempt {
  const [status, setStatus] = useState<Attempt["status"]>("idle");
  return {
    status,
    run: async (action) => {
      if (status === "pending") return false;
      setStatus("pending");
      try {
        await action();
        setStatus("idle");
        return true;
      } catch (error) {
        logger.error("Action failed", {
          message: error instanceof Error ? error.message : String(error),
        });
        setStatus("failed");
        return false;
      }
    },
    reset: () => setStatus("idle"),
  };
}
