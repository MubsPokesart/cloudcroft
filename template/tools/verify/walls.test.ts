import { spawnSync } from "node:child_process";
import path from "node:path";

import { parseJson } from "@croft/core/schema";
import { describe, expect, it } from "vitest";
import { z } from "zod";

const TEMPLATE_ROOT = path.resolve(import.meta.dirname, "../..");
const FIXTURES = path.resolve(import.meta.dirname, "fixtures/walls");
const DEPCRUISE_BIN = path.join(
  TEMPLATE_ROOT,
  "node_modules/dependency-cruiser/bin/dependency-cruiser.mjs",
);

const reportSchema = z.object({
  summary: z.object({
    violations: z.array(
      z.object({ rule: z.object({ name: z.string() }), from: z.string(), to: z.string() }),
    ),
  }),
});

function cruise(tree: string): string[] {
  const run = spawnSync(
    process.execPath,
    [
      DEPCRUISE_BIN,
      "apps",
      "packages",
      "--config",
      path.join(TEMPLATE_ROOT, ".dependency-cruiser.cjs"),
      "--output-type",
      "json",
    ],
    { cwd: path.join(FIXTURES, tree), encoding: "utf8" },
  );
  const report = parseJson("depcruise json report", reportSchema, run.stdout);
  if (!report.ok) throw new Error(`depcruise produced no report:\n${run.stdout}\n${run.stderr}`);
  return report.value.summary.violations
    .map(({ rule, from, to }) => `${rule.name}: ${from} -> ${to}`)
    .toSorted();
}

describe("dependency-cruiser walls", () => {
  it("rejects every wall breach in the bad tree", () => {
    expect(cruise("bad")).toStrictEqual([
      "contracts-stay-plain: packages/contracts/src/note.ts -> fs",
      "contracts-stay-plain: packages/contracts/src/note.ts -> packages/core/src/missing.ts",
      "core-no-ui-imports: packages/core/src/format.ts -> packages/ui/src/button.ts",
      "features-stay-separate: apps/web/src/features/billing/total.ts -> apps/web/src/features/checkout/cart.ts",
      "no-circular: packages/core/src/cycle-a.ts -> packages/core/src/cycle-b.ts",
      "no-prod-import-dev: apps/web/src/main.ts -> apps/web/src/dev/showcase.ts",
      "not-to-unresolvable: packages/core/src/missing.ts -> ./does-not-exist.ts",
      "packages-no-app-imports: packages/ui/src/button.ts -> apps/web/src/main.ts",
      "packages-no-contracts-imports: packages/ui/src/note-field.ts -> packages/contracts/src/note.ts",
      "web-api-type-only: apps/web/src/api/client.ts -> apps/api/src/index.ts",
      "web-api-wall: apps/web/src/features/checkout/api-types.ts -> apps/api/src/index.ts",
    ]);
  });

  it("accepts the allowed paths in the good tree", () => {
    expect(cruise("good")).toStrictEqual([]);
  });
});
