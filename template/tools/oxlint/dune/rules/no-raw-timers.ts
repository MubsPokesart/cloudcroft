import { defineRule } from "@oxlint/plugins";

import { readGlobalName } from "../shared/globals.ts";
import { isInside } from "../shared/paths.ts";

const RAW_TIMERS = new Set([
  "setTimeout",
  "setInterval",
  "requestAnimationFrame",
  "requestIdleCallback",
]);
const ALLOWED_DIRECTORIES = ["packages/core/src/timers", "packages/ui"];

/** Ban raw scheduling primitives outside the abort-safe timer helpers. */
export const noRawTimersRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow setTimeout/setInterval/requestAnimationFrame/requestIdleCallback outside packages/core/src/timers and packages/ui.",
    },
    messages: {
      rawTimer:
        "`{{name}}` is banned here (AGENTS.md: dune/no-raw-timers). In components use `useTimeout`, `useInterval` or `useDebouncedValue` from `@croft/core/react`; elsewhere use `sleep`, `after`, `every` or `nextFrame` from `@croft/core/timers`.",
    },
  },
  create(context) {
    if (isInside(context.filename, ALLOWED_DIRECTORIES)) return {};
    return {
      CallExpression(node) {
        const name = readGlobalName(context.sourceCode, node.callee, RAW_TIMERS);
        if (name !== null) context.report({ node, messageId: "rawTimer", data: { name } });
      },
    };
  },
});
