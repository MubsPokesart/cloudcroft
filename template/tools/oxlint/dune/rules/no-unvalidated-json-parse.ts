import { defineRule } from "@oxlint/plugins";

import { isGlobalMember } from "../shared/globals.ts";
import { isInside } from "../shared/paths.ts";

const PARSE = new Set(["parse"]);
const ALLOWED_DIRECTORIES = ["packages/core/src/schema"];

/** Ban `JSON.parse`, whose `any` result skips boundary validation. */
export const noUnvalidatedJsonParseRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow JSON.parse outside the schema boundary helpers.",
    },
    messages: {
      jsonParse:
        "`JSON.parse` returns unvalidated `any` (AGENTS.md: dune/no-unvalidated-json-parse). Use `parseJson(boundary, schema, text)` from `@croft/core/schema` so the result is decoded at the boundary.",
    },
  },
  create(context) {
    if (isInside(context.filename, ALLOWED_DIRECTORIES)) return {};
    return {
      MemberExpression(node) {
        if (isGlobalMember(context.sourceCode, node, "JSON", PARSE)) {
          context.report({ node, messageId: "jsonParse" });
        }
      },
    };
  },
});
