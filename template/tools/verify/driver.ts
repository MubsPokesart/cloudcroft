import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { parseBoundary, parseJson } from "@croft/core/schema";
import { z } from "zod";

const TEMPLATE_ROOT = path.resolve(import.meta.dirname, "../..");
const DEFAULT_SESSION = "verify-croft";
const COMMAND_TIMEOUT_MS = 60_000;

export interface RunOutput {
  readonly status: number | null;
  readonly stdout: string;
  readonly stderr: string;
}

export type Runner = (args: readonly string[]) => RunOutput;

export class DriverError extends Error {
  readonly command: readonly string[];

  constructor(command: readonly string[], message: string) {
    super(`agent-browser ${command.join(" ")} failed: ${message}`);
    this.name = "DriverError";
    this.command = command;
  }
}

export function defaultBinary(): string {
  const name = process.platform === "win32" ? "agent-browser.exe" : "agent-browser";
  return path.join(TEMPLATE_ROOT, "node_modules/.bin", name);
}

export function spawnRunner(binary: string = defaultBinary()): Runner {
  return (args) => {
    const result = spawnSync(binary, args, { encoding: "utf8", timeout: COMMAND_TIMEOUT_MS });
    if (result.error !== undefined) throw result.error;
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  };
}

const BOUNDARY = "agent-browser --json";
const failureSchema = z.object({ success: z.literal(false), error: z.string() });
const successSchema = z.object({ success: z.literal(true), data: z.looseObject({}) });

const openSchema = z.object({ title: z.string(), url: z.string() });
const snapshotSchema = z.object({ snapshot: z.string() });
const screenshotSchema = z.object({ path: z.string() });
const ackSchema = z.looseObject({});
const consoleSchema = z.object({
  messages: z.array(z.object({ type: z.string(), text: z.string() })),
});
const errorsSchema = z.object({ errors: z.array(z.object({ text: z.string() })) });
const unmeasured = z.looseObject({}).transform(() => null);
const vitalsSchema = z.object({
  url: z.string(),
  ttfb: z.number().nullable(),
  fcp: z.number().nullable(),
  lcp: z.object({ startTime: z.number() }).nullable(),
  cls: z.object({ score: z.number() }).nullable(),
  inp: z.number().nullable().or(unmeasured),
});

export interface Vitals {
  readonly ttfbMs: number | null;
  readonly fcpMs: number | null;
  readonly lcpMs: number | null;
  readonly cls: number | null;
  readonly inpMs: number | null;
}

export type ColorScheme = "dark" | "light";

export interface Driver {
  readonly open: (url: string) => z.infer<typeof openSchema>;
  readonly waitForLoad: () => void;
  readonly waitForText: (text: string) => void;
  readonly setColorScheme: (scheme: ColorScheme) => void;
  readonly snapshot: () => string;
  readonly click: (selector: string) => void;
  readonly press: (key: string) => void;
  readonly vitals: (url: string) => Vitals;
  readonly consoleMessages: () => z.infer<typeof consoleSchema>["messages"];
  readonly pageErrors: () => readonly string[];
  readonly screenshot: (file: string) => string;
  readonly close: () => void;
}

export function createDriver(session: string, run: Runner = spawnRunner()): Driver {
  const exec = <S extends z.ZodType>(schema: S, args: readonly string[]): z.output<S> => {
    const command = ["--session", session, "--json", ...args];
    const output = run(command);
    const failure = parseJson(BOUNDARY, failureSchema, output.stdout);
    if (failure.ok) throw new DriverError(args, failure.value.error);
    const envelope = parseJson(BOUNDARY, successSchema, output.stdout);
    if (!envelope.ok) {
      throw new DriverError(args, output.stderr.trim() || envelope.error.message);
    }
    const data = parseBoundary(`${BOUNDARY} ${args[0] ?? ""}`, schema, envelope.value.data);
    if (!data.ok) throw new DriverError(args, data.error.message);
    return data.value;
  };

  return {
    open: (url) => exec(openSchema, ["open", url]),
    waitForLoad: () => void exec(ackSchema, ["wait", "--load", "networkidle"]),
    waitForText: (text) => void exec(ackSchema, ["wait", "--text", text]),
    setColorScheme: (scheme) => void exec(ackSchema, ["set", "media", scheme]),
    snapshot: () => exec(snapshotSchema, ["snapshot", "-i"]).snapshot,
    click: (selector) => void exec(ackSchema, ["click", selector]),
    press: (key) => void exec(ackSchema, ["press", key]),
    vitals: (url) => {
      const data = exec(vitalsSchema, ["vitals", url]);
      return {
        ttfbMs: data.ttfb,
        fcpMs: data.fcp,
        lcpMs: data.lcp?.startTime ?? null,
        cls: data.cls?.score ?? null,
        inpMs: data.inp,
      };
    },
    consoleMessages: () => exec(consoleSchema, ["console"]).messages,
    pageErrors: () => exec(errorsSchema, ["errors"]).errors.map((error) => error.text),
    screenshot: (file) => exec(screenshotSchema, ["screenshot", file]).path,
    close: () => void exec(ackSchema, ["close"]),
  };
}

export interface EvidenceRequest {
  readonly url: string;
  readonly outDir: string;
  readonly clicks: readonly string[];
  readonly expectText: string | null;
  readonly colorScheme: ColorScheme | null;
}

export interface Evidence {
  readonly url: string;
  readonly title: string;
  readonly before: string;
  readonly after: string;
  readonly snapshot: string;
  readonly vitals: Vitals;
  readonly consoleProblems: readonly string[];
  readonly pageErrors: readonly string[];
  readonly ok: boolean;
}

const PROBLEM_CONSOLE_TYPES = new Set(["error", "warning", "assert"]);

/** Launch → Drive → Evidence → Cleanup for one URL; the browser session is always closed. */
export function captureEvidence(driver: Driver, request: EvidenceRequest): Evidence {
  mkdirSync(request.outDir, { recursive: true });
  try {
    if (request.colorScheme !== null) driver.setColorScheme(request.colorScheme);
    const opened = driver.open(request.url);
    const vitals = driver.vitals(request.url);
    driver.waitForLoad();
    if (request.expectText !== null) driver.waitForText(request.expectText);
    const before = driver.screenshot(path.join(request.outDir, "before.png"));
    const snapshot = driver.snapshot();
    for (const selector of request.clicks) driver.click(selector);
    const after = driver.screenshot(path.join(request.outDir, "after.png"));
    const consoleProblems = driver
      .consoleMessages()
      .flatMap((message) =>
        PROBLEM_CONSOLE_TYPES.has(message.type) ? [`${message.type}: ${message.text}`] : [],
      );
    const pageErrors = driver.pageErrors();
    const ok = consoleProblems.length === 0 && pageErrors.length === 0;
    return {
      url: opened.url,
      title: opened.title,
      before,
      after,
      snapshot,
      vitals,
      consoleProblems,
      pageErrors,
      ok,
    };
  } finally {
    driver.close();
  }
}

function formatMs(value: number | null): string {
  return value === null ? "n/a" : `${value.toFixed(0)} ms`;
}

export function formatEvidence(evidence: Evidence): string {
  const { vitals } = evidence;
  return [
    `${evidence.ok ? "ok  " : "FAIL"} ${evidence.title} (${evidence.url})`,
    `  vitals: TTFB ${formatMs(vitals.ttfbMs)} | FCP ${formatMs(vitals.fcpMs)} | LCP ${formatMs(vitals.lcpMs)} | CLS ${vitals.cls ?? "n/a"} | INP ${formatMs(vitals.inpMs)}`,
    `  screenshots: ${evidence.before} -> ${evidence.after}`,
    `  console problems: ${evidence.consoleProblems.length}`,
    ...evidence.consoleProblems.map((line) => `    ${line}`),
    `  page errors: ${evidence.pageErrors.length}`,
    ...evidence.pageErrors.map((line) => `    ${line}`),
  ].join("\n");
}

const USAGE =
  "usage: bun tools/verify/driver.ts evidence --url <url> [--click <selector>]... [--expect-text <text>] [--dark|--light] [--out <dir>] [--session <name>]";

function runCli(argv: readonly string[]): number {
  const { positionals, values } = parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      url: { type: "string" },
      click: { type: "string", multiple: true, default: [] },
      "expect-text": { type: "string" },
      dark: { type: "boolean", default: false },
      light: { type: "boolean", default: false },
      out: { type: "string" },
      session: { type: "string", default: DEFAULT_SESSION },
    },
  });
  if (positionals[0] !== "evidence" || values.url === undefined) {
    process.stderr.write(`${USAGE}\n`);
    return 2;
  }
  const stamp = new Date().toISOString().replaceAll(/[:.]/gu, "-");
  const outDir = path.resolve(values.out ?? path.join(TEMPLATE_ROOT, ".verify", stamp));
  const colorScheme = values.dark ? "dark" : values.light ? "light" : null;
  const evidence = captureEvidence(createDriver(values.session), {
    url: values.url,
    outDir,
    clicks: values.click,
    expectText: values["expect-text"] ?? null,
    colorScheme,
  });
  writeFileSync(path.join(outDir, "snapshot.txt"), `${evidence.snapshot}\n`);
  writeFileSync(path.join(outDir, "evidence.json"), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${formatEvidence(evidence)}\n  evidence: ${outDir}\n`);
  return evidence.ok ? 0 : 1;
}

if (import.meta.main) {
  process.exitCode = runCli(process.argv.slice(2));
}
