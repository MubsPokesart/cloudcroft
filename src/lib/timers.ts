import { useEffect, useEffectEvent, useState } from "react";

/** Calls `callback` once after `ms`. Pass `null` to cancel. */
export function useTimeout(callback: () => void, ms: number | null): void {
  const onTime = useEffectEvent(callback);
  useEffect(() => {
    if (ms === null) return undefined;
    const id = setTimeout(() => onTime(), ms);
    return () => clearTimeout(id);
  }, [ms]);
}

/** Calls `callback` every `ms`. Pass `null` to pause. */
export function useInterval(callback: () => void, ms: number | null): void {
  const onTick = useEffectEvent(callback);
  useEffect(() => {
    if (ms === null) return undefined;
    const id = setInterval(() => onTick(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

/** The time in milliseconds, updated every minute so that "5 minutes ago" stays true. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), 60_000);
  return now;
}
