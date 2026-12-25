import { defineRule } from "@oxlint/plugins";

import { isGlobalMember } from "../shared/globals.ts";
import { isInside, toPosixPath } from "../shared/paths.ts";

const LOGGER_DIRECTORIES = ["packages/core/src/logger"];

function isEnvModule(filename: string): boolean {
  return toPosixPath(filename).endsWith("/src/env.ts");
}

/** Ban ambient environment reads outside `src/env.ts` and `console.*` outside the logger. */
export const noRawEnvAndConsoleRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow process.env/import.meta.env outside **/src/env.ts and console.* outside packages/core/src/logger.",
    },
    messages: {
      rawEnv:
        "`{{name}}` is banned here (AGENTS.md: dune/no-raw-env-and-console). Read configuration from the validated `env` object exported by this workspace's `src/env.ts`.",
      rawConsole:
        "`console.{{method}}` is banned here (AGENTS.md: dune/no-raw-env-and-console). Use `createLogger` from `@croft/core/logger` for structured logs.",
    },
  },
  create(context) {
    const allowEnv = isEnvModule(context.filename);
    const allowConsole = isInside(context.filename, LOGGER_DIRECTORIES);
    return {
      MemberExpression(node) {
        if (node.computed || node.property.type !== "Identifier") return;
        if (!allowEnv && node.property.name === "env") {
          if (node.object.type === "MetaProperty" && node.object.meta.name === "import") {
            context.report({ node, messageId: "rawEnv", data: { name: "import.meta.env" } });
            return;
          }
          if (isGlobalMember(context.sourceCode, node, "process", null)) {
            context.report({ node, messageId: "rawEnv", data: { name: "process.env" } });
            return;
          }
        }
        if (!allowConsole && isGlobalMember(context.sourceCode, node, "console", null)) {
          context.report({ node, messageId: "rawConsole", data: { method: node.property.name } });
        }
      },
    };
  },
});
