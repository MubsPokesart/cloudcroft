import { useEffect, useRef, useState } from "react";
import { after, every } from "../timers/timers.ts";

/**
 * Calls `callback` once after `delayMs`. Pass `null` to cancel. Always reads the latest callback.
 */
export function useTimeout(callback: () => void, delayMs: number | null): void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  });
  useEffect(
    () => (delayMs === null ? undefined : after(delayMs, () => callbackRef.current())),
    [delayMs],
  );
}

/**
 * Calls `callback` every `delayMs`. Pass `null` to pause. Always reads the latest callback.
 */
export function useInterval(callback: () => void, delayMs: number | null): void {
  const callbackRef = useRef(callback);
  useEffect(() => {
    callbackRef.current = callback;
  });
  useEffect(
    () => (delayMs === null ? undefined : every(delayMs, () => callbackRef.current())),
    [delayMs],
  );
}

/**
 * Returns `value` after it has stopped changing for `delayMs`.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => after(delayMs, () => setDebounced(value)), [value, delayMs]);
  return debounced;
}

/**
 * The time in epoch milliseconds, updated every minute while the page is open. Use it instead of
 * `Date.now()` in a component, whose text the React Compiler would keep from the first render.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 60_000);
  return now;
}
