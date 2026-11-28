import { defineRule } from "@oxlint/plugins";

import { readGlobalName } from "../shared/globals.ts";
import { isInside } from "../shared/paths.ts";

import type { ESTree } from "@oxlint/plugins";

const RAW_HTTP = new Set(["fetch", "XMLHttpRequest"]);
const ALLOWED_DIRECTORIES = ["packages/core/src/http", "apps/web/src/api"];

/** Ban global fetch/XMLHttpRequest outside the typed HTTP bridge. */
export const noRawFetchRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow global fetch and XMLHttpRequest outside packages/core/src/http and apps/web/src/api.",
    },
    messages: {
      rawFetch:
        "`{{name}}` is banned here (AGENTS.md: dune/no-raw-fetch). Call the typed Hono RPC `apiClient` from `apps/web/src/api/client.ts` and read it with `useApiQuery`, or use `requestJson` / `fetchWithTimeout` from `@croft/core`.",
    },
  },
  create(context) {
    if (isInside(context.filename, ALLOWED_DIRECTORIES)) return {};
    const report = (node: ESTree.Node): void => {
      const name = readGlobalName(context.sourceCode, node, RAW_HTTP);
      if (name !== null) context.report({ node, messageId: "rawFetch", data: { name } });
    };
    return {
      CallExpression(node) {
        report(node.callee);
      },
      NewExpression(node) {
        report(node.callee);
      },
    };
  },
});
