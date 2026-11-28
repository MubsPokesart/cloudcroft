import { SKILL_PACKS, skillInstallArgs } from "./skills.ts";

export interface CommandResult {
  readonly ok: boolean;
  readonly output: string;
}

/** Runs one command to completion in `cwd`; injected so the step plan can be tested without side effects. */
export type Runner = (cwd: string, command: readonly string[]) => CommandResult;

export interface SetupStep {
  readonly label: string;
  readonly command: readonly string[];
  /** Required steps abort the scaffold; optional ones (network skills, the first commit) only warn. */
  readonly required: boolean;
}

export interface SetupPlan {
  readonly appName: string;
  readonly installSkills: boolean;
}

/** `bun` itself, so `bun x` and `bun run` work on Windows without relying on a `bunx` shim. */
const BUN = process.execPath;

export const runCommand: Runner = (cwd, command) => {
  const result = Bun.spawnSync([...command], { cwd, stdout: "pipe", stderr: "pipe" });
  return {
    ok: result.exitCode === 0,
    output: `${result.stdout.toString()}${result.stderr.toString()}`.trim(),
  };
};

export function setupSteps(plan: SetupPlan): SetupStep[] {
  const skills = plan.installSkills
    ? SKILL_PACKS.map((pack) => ({
        label: `Installing the ${pack.id} skill pack`,
        command: [BUN, ...skillInstallArgs(pack)],
        required: false,
      }))
    : [];
  return [
    {
      label: "Initializing git",
      command: ["git", "init", "--initial-branch=main"],
      required: true,
    },
    { label: "Installing dependencies", command: [BUN, "install"], required: true },
    ...skills,
    { label: "Formatting", command: [BUN, "run", "format"], required: true },
    { label: "Installing git hooks", command: [BUN, "x", "lefthook", "install"], required: true },
    { label: "Staging files", command: ["git", "add", "--all"], required: false },
    {
      label: "Creating the initial commit",
      command: [
        "git",
        "commit",
        "--quiet",
        "--no-verify",
        "--message",
        `chore: scaffold ${plan.appName} with create-cloudcroft`,
      ],
      required: false,
    },
  ];
}

/** Runs every step in order; returns the warnings from optional steps that failed. */
export function runSetup(
  cwd: string,
  steps: readonly SetupStep[],
  runner: Runner,
  log: (line: string) => void,
): string[] {
  const warnings: string[] = [];
  for (const step of steps) {
    log(`• ${step.label}`);
    const result = runner(cwd, step.command);
    if (result.ok) continue;
    const detail = `${step.label} failed (${step.command.join(" ")}):\n${result.output}`;
    if (step.required) throw new Error(detail);
    warnings.push(detail);
  }
  return warnings;
}
