export type ToolName = "bun" | "git" | "agent-browser";

export interface ToolStatus {
  readonly name: ToolName;
  readonly available: boolean;
  readonly version: string | undefined;
  readonly required: boolean;
}

const TOOL_REQUIREMENTS: ReadonlyArray<{ readonly name: ToolName; readonly required: boolean }> = [
  { name: "bun", required: true },
  { name: "git", required: true },
  { name: "agent-browser", required: false },
];

function probeVersion(name: ToolName): string | undefined {
  try {
    const result = Bun.spawnSync([name, "--version"], { stdout: "pipe", stderr: "ignore" });
    if (result.exitCode !== 0) {
      return undefined;
    }
    return result.stdout.toString().trim().split("\n")[0];
  } catch {
    return undefined;
  }
}

export function verifyEnvironment(): readonly ToolStatus[] {
  return TOOL_REQUIREMENTS.map(({ name, required }) => {
    const version = probeVersion(name);
    return { name, available: version !== undefined, version, required };
  });
}

export function missingRequiredTools(statuses: readonly ToolStatus[]): readonly ToolName[] {
  return statuses.filter((status) => status.required && !status.available).map(({ name }) => name);
}
