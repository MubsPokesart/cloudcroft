#!/usr/bin/env bun
import path from "node:path";
import { parseArgs } from "node:util";

import { scaffold } from "./scaffold.ts";
import { runCommand, runSetup, setupSteps } from "./setup.ts";
import { SKILL_PACKS } from "./skills.ts";
import { missingRequiredTools, verifyEnvironment } from "./verify-env.ts";

const USAGE = `Usage: bunx create-cloudcroft <app> [--web-only] [--skills | --skip-skills]

  <app>          lowercase name: letters, digits and dashes (becomes @<app>/web, verify-<app>, ...)
  --web-only     Vite SPA only: drop apps/api and the Hono RPC bridge
  --skills       install the external skill packs without asking
  --skip-skills  do not install external skill packs
  -h, --help     show this help
`;

const APP_NAME = /^[a-z][a-z0-9-]*$/u;
/** Device names Windows refuses as file or folder names. */
const WINDOWS_RESERVED = /^(?:con|prn|aux|nul|com\d|lpt\d)$/u;

export interface CliOptions {
  readonly appName: string;
  readonly webOnly: boolean;
  readonly skills: "ask" | "install" | "skip";
}

function write(line: string): void {
  process.stdout.write(`${line}\n`);
}

/** What the CLI should do: scaffold with these options, or exit with a message (help or a usage error). */
export type CliCommand =
  | { readonly kind: "scaffold"; readonly options: CliOptions }
  | { readonly kind: "exit"; readonly code: 0 | 1; readonly message: string };

function usageError(message: string): CliCommand {
  return { kind: "exit", code: 1, message: `${message}\n\n${USAGE}` };
}

function readArgs(argv: readonly string[]) {
  return parseArgs({
    args: [...argv],
    allowPositionals: true,
    options: {
      "web-only": { type: "boolean", default: false },
      skills: { type: "boolean", default: false },
      "skip-skills": { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
}

/** Parses argv without the runtime and script paths. */
export function parseCli(argv: readonly string[]): CliCommand {
  let parsed: ReturnType<typeof readArgs>;
  try {
    parsed = readArgs(argv);
  } catch (error) {
    return usageError(error instanceof Error ? error.message : String(error));
  }
  const { values, positionals } = parsed;
  if (values.help) return { kind: "exit", code: 0, message: USAGE };
  const [appName, ...extra] = positionals;
  if (appName === undefined || extra.length > 0)
    return usageError("Expected exactly one <app> name.");
  if (!APP_NAME.test(appName) || WINDOWS_RESERVED.test(appName)) {
    return usageError(
      `Invalid app name "${appName}": use lowercase letters, digits and dashes, starting with a letter.`,
    );
  }
  if (values.skills && values["skip-skills"]) {
    return usageError("Pass either --skills or --skip-skills, not both.");
  }
  const skills = values.skills ? "install" : values["skip-skills"] ? "skip" : "ask";
  return { kind: "scaffold", options: { appName, webOnly: values["web-only"], skills } };
}
function shouldInstallSkills(choice: CliOptions["skills"]): boolean {
  if (choice !== "ask") return choice === "install";
  if (process.stdin.isTTY !== true) return false;
  const packs = SKILL_PACKS.map((pack) => pack.id).join(", ");
  const answer = prompt(`Install external skill packs (${packs})? [Y/n]`);
  return answer === null || !/^n/iu.test(answer.trim());
}

function main(argv: readonly string[]): number {
  const command = parseCli(argv);
  if (command.kind === "exit") {
    (command.code === 0 ? process.stdout : process.stderr).write(command.message);
    return command.code;
  }
  const parsed = command.options;
  const missing = missingRequiredTools(verifyEnvironment());
  if (missing.length > 0) {
    process.stderr.write(
      `Missing required tools: ${missing.join(", ")}. Install them and retry.\n`,
    );
    return 1;
  }
  const targetDir = path.resolve(process.cwd(), parsed.appName);
  const installSkills = shouldInstallSkills(parsed.skills);
  write(`Creating ${parsed.appName}${parsed.webOnly ? " (web only)" : ""} in ${targetDir}`);
  scaffold({ appName: parsed.appName, targetDir, webOnly: parsed.webOnly });
  const warnings = runSetup(
    targetDir,
    setupSteps({ appName: parsed.appName, installSkills }),
    runCommand,
    write,
  );
  for (const warning of warnings) process.stderr.write(`warning: ${warning}\n`);
  write(
    `\nDone. Next:\n  cd ${parsed.appName}\n  bun run dev\n  bun run check\n\nThen tell your coding agent, however vague the idea is:\n  Grill me on the design of <your idea>\n`,
  );
  if (!installSkills) {
    write(
      "External skill packs were skipped; re-run with --skills in a new app or install them with `bunx skills add`.",
    );
  }
  return 0;
}

if (import.meta.main) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(
      `create-cloudcroft: ${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  }
}
