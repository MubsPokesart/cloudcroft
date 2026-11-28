import { useEffect, useRef } from "react";

type EffectCleanup = () => void;
type EffectCallback = () => EffectCleanup | undefined | void;

/**
 * Runs `effect` once after the component mounts and its cleanup once on unmount.
 * Use for wiring imperative, mount-scoped integrations (focus, global listeners, analytics).
 * Prefer TanStack Query, router loaders, or render-time derivation for data and derived state.
 */
export function useMountEffect(effect: EffectCallback): void {
  const effectRef = useRef(effect);
  useEffect(() => effectRef.current() ?? undefined, []);
}

/**
 * Synchronizes an external system (DOM API, subscription, third-party widget) with `value`.
 * `sync` re-runs whenever `value` or `sync` change by `Object.is`; return a cleanup to tear down.
 * The React Compiler memoizes inline `sync` callbacks, so callers do not need `useCallback`.
 */
export function useExternalSyncEffect<T>(
  value: T,
  sync: (value: T) => EffectCleanup | undefined | void,
): void {
  useEffect(() => sync(value) ?? undefined, [sync, value]);
}
