import { cpSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

/** One required change to a template file; `find` must match or the scaffold fails loudly. */
export interface TextEdit {
  readonly file: string;
  readonly find: string | RegExp;
  readonly replace: string;
}

/** How one flag changes a freshly copied template. Applied top to bottom. */
export interface Variant {
  readonly flag: "--web-only" | "--sqlite";
  readonly moves: readonly { readonly from: string; readonly to: string }[];
  readonly removes: readonly string[];
  readonly edits: readonly TextEdit[];
  /** Folder in `overlays/` copied over the result. */
  readonly overlay: string;
}

const OVERLAYS_DIR = path.resolve(import.meta.dirname, "../overlays");

function matches(text: string, find: string | RegExp): boolean {
  return find instanceof RegExp ? text.search(find) !== -1 : text.includes(find);
}

function applyEdit(root: string, flag: string, edit: TextEdit): void {
  const file = path.join(root, edit.file);
  const text = readFileSync(file, "utf8");
  if (!matches(text, edit.find)) {
    throw new Error(
      `${flag}: ${edit.file} no longer contains ${String(edit.find)}. Update packages/create-cloudcroft/src/variants/ to match the template.`,
    );
  }
  // A replacer function keeps `$` in the replacement literal.
  writeFileSync(
    file,
    text.replace(edit.find, () => edit.replace),
  );
}

/** A missing path to move or remove throws too, so the lists cannot drift from the template. */
export function applyVariant(root: string, variant: Variant): void {
  for (const { from, to } of variant.moves) renameSync(path.join(root, from), path.join(root, to));
  for (const removed of variant.removes) rmSync(path.join(root, removed), { recursive: true });
  for (const edit of variant.edits) applyEdit(root, variant.flag, edit);
  cpSync(path.join(OVERLAYS_DIR, variant.overlay), root, { recursive: true });
}
