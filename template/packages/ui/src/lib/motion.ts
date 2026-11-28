const SNAP_ATTRIBUTE = "data-motion-snap";

/**
 * Runs a keyboard-triggered action with 0ms motion so power-user shortcuts feel instant.
 * Popups opened inside `action` skip their enter animation for the next two frames.
 */
export function snapKeyboardAction(action: () => void): void {
  const root = document.documentElement;
  root.setAttribute(SNAP_ATTRIBUTE, "");
  action();
  requestAnimationFrame(() => {
    requestAnimationFrame(() => root.removeAttribute(SNAP_ATTRIBUTE));
  });
}
