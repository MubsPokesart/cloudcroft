import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import {
  DriverError,
  captureEvidence,
  createDriver,
  type RunOutput,
  type Runner,
} from "./driver.ts";

interface FakeBrowser {
  readonly calls: string[][];
  readonly run: Runner;
}

function reply(data: unknown): RunOutput {
  return { status: 0, stdout: JSON.stringify({ success: true, data, error: null }), stderr: "" };
}

const PAGE = {
  open: reply({ title: "croft", url: "http://localhost:5173/" }),
  vitals: reply({
    url: "http://localhost:5173/",
    ttfb: 4.4,
    fcp: 148,
    lcp: { element: "p", startTime: 152, size: 18_450, url: null },
    cls: { entries: [], score: 0 },
    inp: null,
  }),
  snapshot: reply({ snapshot: '- button "Dark" [ref=e1]', refs: {} }),
  screenshot: reply({ path: "shot.png" }),
  ack: reply({}),
};

function fakeBrowser(overrides: Readonly<Record<string, RunOutput>>): FakeBrowser {
  const calls: string[][] = [];
  const run: Runner = (args) => {
    calls.push([...args]);
    const [command = ""] = args.slice(3);
    const scripted = new Map(
      Object.entries({
        ...PAGE,
        console: reply({ messages: [] }),
        errors: reply({ errors: [] }),
        ...overrides,
      }),
    );
    return scripted.get(command) ?? PAGE.ack;
  };
  return { calls, run };
}

const EVIDENCE_STEPS = [
  "set media dark",
  "open http://localhost:5173/",
  "vitals http://localhost:5173/",
  "wait --load networkidle",
  "wait --text Hello",
  expect.stringMatching(/^screenshot .*before\.png$/u),
  "snapshot -i",
  "click @e1",
  expect.stringMatching(/^screenshot .*after\.png$/u),
  "console",
  "errors",
  "close",
];

const tempDirs: string[] = [];

function evidenceDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "croft-driver-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("createDriver", () => {
  it("scopes every command to the session in JSON mode and summarizes vitals", () => {
    const browser = fakeBrowser({});
    const driver = createDriver("verify-test", browser.run);

    expect(driver.vitals("http://localhost:5173/")).toStrictEqual({
      ttfbMs: 4.4,
      fcpMs: 148,
      lcpMs: 152,
      cls: 0,
      inpMs: null,
    });
    expect(browser.calls).toStrictEqual([
      ["--session", "verify-test", "--json", "vitals", "http://localhost:5173/"],
    ]);
  });

  it("surfaces agent-browser failures as DriverError with the CLI message", () => {
    const browser = fakeBrowser({
      click: {
        status: 1,
        stdout: JSON.stringify({ success: false, data: null, error: "Element not found: #nope" }),
        stderr: "",
      },
    });

    expect(() => createDriver("verify-test", browser.run).click("#nope")).toThrow(
      new DriverError(["click", "#nope"], "Element not found: #nope"),
    );
  });

  it("reports unparseable output instead of trusting it", () => {
    const browser = fakeBrowser({ snapshot: { status: 1, stdout: "", stderr: "daemon crashed" } });

    expect(() => createDriver("verify-test", browser.run).snapshot()).toThrow(/daemon crashed/u);
  });
});

describe("captureEvidence", () => {
  it("passes a clean page and records before/after screenshots around the clicks", () => {
    const browser = fakeBrowser({});
    const evidence = captureEvidence(createDriver("verify-test", browser.run), {
      url: "http://localhost:5173/",
      outDir: evidenceDir(),
      clicks: ["@e1"],
      expectText: "Hello",
      colorScheme: "dark",
    });

    expect(evidence.ok).toBe(true);
    expect(browser.calls.map((call) => call.slice(3).join(" "))).toStrictEqual(EVIDENCE_STEPS);
  });
});

describe("captureEvidence failures", () => {
  it("fails on console errors or page errors but ignores debug noise", () => {
    const browser = fakeBrowser({
      console: reply({
        messages: [
          { type: "debug", text: "[vite] connected." },
          { type: "error", text: "Failed to load resource" },
        ],
      }),
      errors: reply({ errors: [{ text: "Error: boom", line: 0, column: 1, url: null }] }),
    });
    const evidence = captureEvidence(createDriver("verify-test", browser.run), {
      url: "http://localhost:5173/",
      outDir: evidenceDir(),
      clicks: [],
      expectText: null,
      colorScheme: null,
    });

    expect(evidence).toMatchObject({
      ok: false,
      consoleProblems: ["error: Failed to load resource"],
      pageErrors: ["Error: boom"],
    });
  });

  it("closes the browser session even when a drive step fails", () => {
    const browser = fakeBrowser({
      click: {
        status: 1,
        stdout: JSON.stringify({ success: false, data: null, error: "covered" }),
        stderr: "",
      },
    });
    const driver = createDriver("verify-test", browser.run);
    const request = {
      url: "http://localhost:5173/",
      outDir: evidenceDir(),
      clicks: ["@e9"],
      expectText: null,
      colorScheme: null,
    };

    expect(() => captureEvidence(driver, request)).toThrow(DriverError);
    expect(browser.calls.at(-1)?.slice(3)).toStrictEqual(["close"]);
  });
});
