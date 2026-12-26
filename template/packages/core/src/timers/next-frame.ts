/**
 * Schedules `callback` for the next animation frame and returns a cancel function.
 */
export function nextFrame(callback: () => void): () => void {
  const id = requestAnimationFrame(() => callback());
  return () => cancelAnimationFrame(id);
}
