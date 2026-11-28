/**
 * `prepack` copies the repo's live `template/` into the package (npm strips `.gitignore`,
 * so it ships as `gitignore`); `postpack` (`--clean`) removes the copy again.
 */
import { existsSync, renameSync, rmSync } from "node:fs";
import path from "node:path";

import { copyTree, PACKED_GITIGNORE, readIgnoreRules } from "../src/scaffold.ts";

const packageDir = path.resolve(import.meta.dirname, "..");
const bundled = path.join(packageDir, "template");
const source = path.resolve(packageDir, "../../template");

rmSync(bundled, { force: true, recursive: true });
if (!process.argv.includes("--clean")) {
  copyTree(source, bundled, readIgnoreRules(source));
  const gitignore = path.join(bundled, ".gitignore");
  if (existsSync(gitignore)) renameSync(gitignore, path.join(bundled, PACKED_GITIGNORE));
  process.stdout.write(`Bundled ${source} into ${bundled}\n`);
}
