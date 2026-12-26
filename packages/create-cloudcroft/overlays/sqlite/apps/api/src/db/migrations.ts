/**
 * Applied in order, each one once per database file. Only add to the end: a file that already ran an
 * entry never sees a later edit to it.
 */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE saved_stories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    note TEXT NOT NULL,
    url TEXT NOT NULL,
    saved_at TEXT NOT NULL
  ) STRICT`,
];
