import { readFileSync } from "node:fs";
import path from "node:path";
import { brotliCompressSync, constants } from "node:zlib";

import { parseJson } from "@croft/core/schema";
import { z } from "zod";

export const BUDGETS_KB = { coldJs: 150, routeJs: 50, css: 20 } as const;

/** The page at `/`, split out by the router plugin but downloaded on every first visit there. */
const LANDING_PAGE = /^src\/routes\/index\.tsx\?/u;
const DEV_SOURCE = /(?:^|\/)src\/dev\//u;

const chunkSchema = z.object({
  file: z.string(),
  src: z.string().optional(),
  isEntry: z.boolean().optional(),
  isDynamicEntry: z.boolean().optional(),
  imports: z.array(z.string()).optional(),
  css: z.array(z.string()).optional(),
});

const manifestSchema = z.record(z.string(), chunkSchema);

export type ViteManifest = z.infer<typeof manifestSchema>;

export interface BudgetLine {
  readonly label: string;
  readonly kB: number;
  readonly limitKb: number;
  readonly detail: string;
}

export interface BudgetReport {
  readonly lines: readonly BudgetLine[];
  readonly devLeaks: readonly string[];
  readonly ok: boolean;
}

export function readManifest(distDir: string): ViteManifest {
  const manifestPath = path.join(distDir, ".vite/manifest.json");
  const result = parseJson(manifestPath, manifestSchema, readFileSync(manifestPath, "utf8"));
  if (!result.ok) throw result.error;
  return result.value;
}

function staticClosure(manifest: ViteManifest, roots: readonly string[]): Set<string> {
  const seen = new Set<string>();
  const pending = [...roots];
  for (let key = pending.pop(); key !== undefined; key = pending.pop()) {
    if (seen.has(key)) continue;
    seen.add(key);
    pending.push(...(manifest[key]?.imports ?? []));
  }
  return seen;
}

function brotliKb(distDir: string, files: Iterable<string>): number {
  let bytes = 0;
  for (const file of new Set(files)) {
    const compressed = brotliCompressSync(readFileSync(path.join(distDir, file)), {
      params: { [constants.BROTLI_PARAM_QUALITY]: constants.BROTLI_MAX_QUALITY },
    });
    bytes += compressed.byteLength;
  }
  return bytes / 1000;
}

function chunkFiles(manifest: ViteManifest, keys: Iterable<string>): string[] {
  return [...keys].flatMap((key) => {
    const file = manifest[key]?.file;
    return file?.endsWith(".js") === true ? [file] : [];
  });
}

function cssFiles(manifest: ViteManifest, keys: Iterable<string>): string[] {
  return [...keys].flatMap((key) => manifest[key]?.css ?? []);
}

export function measureBudget(distDir: string, manifest: ViteManifest): BudgetReport {
  const firstVisit = Object.keys(manifest).filter(
    (key) => manifest[key]?.isEntry === true || LANDING_PAGE.test(key),
  );
  const cold = staticClosure(manifest, firstVisit);

  let routeKb = 0;
  let routeName = "no lazy routes";
  for (const [key, chunk] of Object.entries(manifest)) {
    if (chunk.isDynamicEntry !== true || cold.has(key)) continue;
    const own = [...staticClosure(manifest, [key])].filter((member) => !cold.has(member));
    const kB = brotliKb(distDir, chunkFiles(manifest, own));
    if (kB >= routeKb) {
      routeKb = kB;
      routeName = `largest: ${chunk.src ?? key}`;
    }
  }

  const lines: BudgetLine[] = [
    {
      label: "cold JS",
      kB: brotliKb(distDir, chunkFiles(manifest, cold)),
      limitKb: BUDGETS_KB.coldJs,
      detail: `${cold.size} chunk(s) from ${firstVisit.join(", ")}`,
    },
    { label: "route JS", kB: routeKb, limitKb: BUDGETS_KB.routeJs, detail: routeName },
    {
      label: "CSS",
      kB: brotliKb(distDir, cssFiles(manifest, cold)),
      limitKb: BUDGETS_KB.css,
      detail: "first-view stylesheets",
    },
  ];
  const devLeaks = Object.entries(manifest).flatMap(([key, chunk]) =>
    DEV_SOURCE.test(key) || DEV_SOURCE.test(chunk.src ?? "") ? [key] : [],
  );
  const ok = devLeaks.length === 0 && lines.every((line) => line.kB <= line.limitKb);
  return { lines, devLeaks, ok };
}

export function formatReport(report: BudgetReport): string {
  const rows = report.lines.map((line) => {
    const status = line.kB <= line.limitKb ? "ok  " : "FAIL";
    const size = `${line.kB.toFixed(2)} kB`.padStart(10);
    return `  ${status} ${line.label.padEnd(8)} ${size} / ${line.limitKb} kB  (${line.detail})`;
  });
  if (report.lines.some((line) => line.kB > line.limitKb && line.label.endsWith("JS"))) {
    rows.push(
      "  fix  load code a page does not need at first with `lazyRouteComponent`, as",
      "       apps/web/src/features/stories/story-search.tsx does with its save dialog",
    );
  }
  const leaks =
    report.devLeaks.length === 0
      ? ["  ok   no src/dev/** modules in the production manifest"]
      : report.devLeaks.map((key) => `  FAIL dev-only module shipped to production: ${key}`);
  return ["Brotli budget (quality 11)", ...rows, ...leaks].join("\n");
}

if (import.meta.main) {
  const distDir = path.resolve(
    process.argv[2] ?? path.join(import.meta.dirname, "../../apps/web/dist"),
  );
  const report = measureBudget(distDir, readManifest(distDir));
  process.stdout.write(`${formatReport(report)}\n`);
  process.exitCode = report.ok ? 0 : 1;
}
