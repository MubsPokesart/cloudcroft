/** Each entry runs once per database, in order. Add new ones at the end and never edit an old one. */
export const MIGRATIONS: readonly string[] = [
  `CREATE TABLE stories (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    url TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    saved_at TEXT NOT NULL
  ) STRICT`,
];
