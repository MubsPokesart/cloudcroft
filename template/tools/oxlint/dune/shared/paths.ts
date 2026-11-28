/** Normalize a linted filename to forward slashes so path checks work on Windows and POSIX. */
export function toPosixPath(filename: string): string {
  return filename.replaceAll("\\", "/");
}

/** Reports whether the linted file lives under any of the given repo-relative directory prefixes. */
export function isInside(filename: string, directories: readonly string[]): boolean {
  const path = `/${toPosixPath(filename).replace(/^\/+/u, "")}`;
  return directories.some((directory) =>
    path.includes(`/${directory.replaceAll(/^\/+|\/+$/gu, "")}/`),
  );
}

/** Reports whether the linted file's path ends with the given repo-relative suffix. */
export function endsWithPath(filename: string, suffix: string): boolean {
  return toPosixPath(filename).endsWith(`/${suffix}`) || toPosixPath(filename) === suffix;
}
