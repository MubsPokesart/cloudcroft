export function save(write: () => void): void {
  try {
    write();
  } catch {}
}
