import { randomBytes } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { formatReport, measureBudget, type ViteManifest } from "./bundle-budget.ts";

const dirs: string[] = [];

function dist(files: Readonly<Record<string, string>>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "croft-budget-"));
  dirs.push(dir);
  mkdirSync(path.join(dir, "assets"));
  for (const [name, contents] of Object.entries(files))
    writeFileSync(path.join(dir, name), contents);
  return dir;
}

const incompressible = (bytes: number): string => randomBytes(bytes).toString("base64");

const HEALTHY: ViteManifest = {
  "index.html": {
    file: "assets/index.js",
    src: "index.html",
    isEntry: true,
    imports: ["_vendor.js"],
    css: ["assets/index.css"],
  },
  "_vendor.js": { file: "assets/vendor.js" },
  "src/routes/index.tsx?tsr-split=component": { file: "assets/home.js", isDynamicEntry: true },
  "src/routes/settings.tsx": {
    file: "assets/settings.js",
    isDynamicEntry: true,
    imports: ["_vendor.js"],
  },
};

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("measureBudget", () => {
  it("passes a small app and charges lazy routes only for code the cold path lacks", () => {
    const dir = dist({
      "assets/index.js": incompressible(4000),
      "assets/home.js": "",
      "assets/vendor.js": incompressible(4000),
      "assets/settings.js": incompressible(2000),
      "assets/index.css": "body{margin:0}",
    });
    const report = measureBudget(dir, HEALTHY);
    const [coldKb = 0, routeKb = 0] = report.lines.map((line) => line.kB);
    expect(report.ok).toBe(true);
    expect(routeKb).toBeGreaterThan(2);
    expect(routeKb).toBeLessThan(coldKb);
  });

  it("fails when cold JS exceeds 150 kB Brotli", () => {
    const dir = dist({
      "assets/index.js": incompressible(260_000),
      "assets/home.js": "",
      "assets/vendor.js": "",
      "assets/settings.js": "",
      "assets/index.css": "",
    });
    const report = measureBudget(dir, HEALTHY);
    expect(report.ok).toBe(false);
    expect(report.lines[0]?.kB).toBeGreaterThan(150);
    expect(formatReport(report)).toContain("apps/web/src/routes");
  });

  it("counts the page at / as part of the first visit", () => {
    const dir = dist({
      "assets/index.js": incompressible(100_000),
      "assets/vendor.js": "",
      "assets/settings.js": "",
      "assets/home.js": incompressible(40_000),
      "assets/index.css": "",
    });
    const report = measureBudget(dir, HEALTHY);
    expect(report.lines[0]?.kB).toBeGreaterThan(130);
    expect(report.lines[1]?.kB).toBeLessThan(1);
  });

  it("refuses to measure when the page at / has moved", () => {
    const moved: ViteManifest = {
      "index.html": { file: "assets/index.js", isEntry: true },
      "src/routes/_app/index.tsx?tsr-split=component": { file: "assets/home.js" },
    };
    expect(() => measureBudget(dist({}), moved)).toThrow(/LANDING_PAGE/u);
  });

  it("fails when a src/dev module reaches the production manifest", () => {
    const dir = dist({ "assets/index.js": "", "assets/showcase.js": "" });
    const report = measureBudget(dir, {
      "index.html": { file: "assets/index.js", isEntry: true },
      "src/dev/showcase/page.tsx": { file: "assets/showcase.js", isDynamicEntry: true },
    });
    expect(report.ok).toBe(false);
    expect(report.devLeaks).toStrictEqual(["src/dev/showcase/page.tsx"]);
  });
});
