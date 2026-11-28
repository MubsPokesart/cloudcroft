import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const API_PREFIX = /^\/api(?:\/|$)/u;
const WEB_SOURCE = /\/apps\/web\/src\//u;
const API_BRIDGE = /\/apps\/web\/src\/api\//u;

/** Example gardening rule: web code reaches the API through the typed RPC client, never by URL. */
export const noHardcodedApiPathsRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow hard-coded `/api/...` URLs in apps/web outside the RPC bridge.",
    },
    messages: {
      hardcodedPath:
        "Hard-coded API path `{{path}}` (AGENTS.md: local/no-hardcoded-api-paths). Call the typed `apiClient` from `apps/web/src/api/client.ts` so routes stay type-checked end to end.",
    },
  },
  create(context) {
    const filename = context.filename.replaceAll("\\", "/");
    if (!WEB_SOURCE.test(filename) || API_BRIDGE.test(filename)) return {};
    const check = (node: ESTree.Node, value: string): void => {
      if (API_PREFIX.test(value)) {
        context.report({ node, messageId: "hardcodedPath", data: { path: value } });
      }
    };
    return {
      Literal(node) {
        if (node.raw !== null && /^["']/u.test(node.raw)) check(node, String(node.value));
      },
      TemplateElement(node) {
        check(node, node.value.cooked ?? node.value.raw);
      },
    };
  },
});
