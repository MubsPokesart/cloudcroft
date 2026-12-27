import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const API_ROUTES = /\/apps\/api\/src\/routes\//u;
const TEST_FILE = /\.test\.ts$/u;
const RAW_READERS = new Set([
  "arrayBuffer",
  "blob",
  "formData",
  "header",
  "json",
  "param",
  "parseBody",
  "queries",
  "query",
  "text",
]);

function memberName(node: ESTree.MemberExpression): string | null {
  if (!node.computed && node.property.type === "Identifier") return node.property.name;
  if (node.computed && node.property.type === "Literal") return String(node.property.value);
  return null;
}

/** API routes read request input only through `zValidator`, so bad input is a 400 and never a 500. */
export const noUnvalidatedApiInputRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow reading `c.req` input in apps/api routes without `zValidator`.",
    },
    messages: {
      rawInput:
        '`req.{{method}}()` is unvalidated input (AGENTS.md: local/no-unvalidated-api-input). Add `zValidator("json" | "query" | "param" | "form" | "header", Schema)` from `@hono/zod-validator` to the route, then read `c.req.valid(...)`. Copy `apps/api/src/routes/saved-stories.ts`.',
    },
  },
  create(context) {
    const filename = context.filename.replaceAll("\\", "/");
    if (!API_ROUTES.test(filename) || TEST_FILE.test(filename)) return {};
    return {
      CallExpression(node) {
        if (node.callee.type !== "MemberExpression") return;
        const method = memberName(node.callee);
        if (method === null || !RAW_READERS.has(method)) return;
        const request = node.callee.object;
        if (request.type !== "MemberExpression" || memberName(request) !== "req") return;
        context.report({ node, messageId: "rawInput", data: { method } });
      },
    };
  },
});
