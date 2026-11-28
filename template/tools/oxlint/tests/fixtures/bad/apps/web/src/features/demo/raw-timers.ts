export function remindLater(remind: () => void): number {
  return setTimeout(remind, 1000);
}
