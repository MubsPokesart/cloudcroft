import { defineRule } from "@oxlint/plugins";

import type { Comment } from "@oxlint/plugins";

const BANNED_DIRECTIVE = /^[\s*]*@ts-(ignore|nocheck)\b/u;
const TS_EXPECT_ERROR = /^[\s*]*@ts-expect-error\b(.*)$/su;
const LINT_DISABLE = /^[\s*]*((?:oxlint|eslint)-disable(?:-next-line|-line)?)(?=\s|$)(.*)$/su;
const METADATA =
  /reason:\s*(?<reason>[^|]*\S)\s*\|\s*expires:\s*(?<expires>\d{4}-\d{2}-\d{2})\s*\|\s*approved-by:\s*@[A-Za-z0-9][\w-]*(?:\/[\w.-]+)?\s*$/su;

type Directive = { name: string; rest: string };

function readDirective(comment: Comment): Directive | null {
  const expectError = TS_EXPECT_ERROR.exec(comment.value);
  if (expectError !== null) return { name: "@ts-expect-error", rest: expectError[1] ?? "" };
  const lintDisable = LINT_DISABLE.exec(comment.value);
  if (lintDisable === null) return null;
  return { name: lintDisable[1] ?? "oxlint-disable", rest: lintDisable[2] ?? "" };
}

function isCalendarDate(isoDate: string): boolean {
  const parsed = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(isoDate);
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Gap #6 governance: every lint/type suppression must carry a reason, an expiry date and a
 * human approver, and must name the rules it disables.
 */
export const strictSuppressionFormatRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Require `reason: … | expires: YYYY-MM-DD | approved-by: @handle` on suppressions; ban @ts-ignore/@ts-nocheck and expired suppressions.",
    },
    messages: {
      banned:
        "`@ts-{{directive}}` is banned (AGENTS.md: dune/strict-suppression-format). Fix the type error, or use `// @ts-expect-error -- reason: <why> | expires: YYYY-MM-DD | approved-by: @handle`.",
      blanket:
        "`{{directive}}` must name the specific rules it disables (AGENTS.md: dune/strict-suppression-format).",
      missingMetadata:
        "`{{directive}}` needs `-- reason: <why> | expires: YYYY-MM-DD | approved-by: @handle` (AGENTS.md: dune/strict-suppression-format).",
      invalidDate: "Suppression expiry `{{expires}}` is not a real calendar date (YYYY-MM-DD).",
      expired:
        "Suppression expired on {{expires}} (AGENTS.md: dune/strict-suppression-format). Fix the underlying issue or get a fresh human approval with a new expiry.",
    },
  },
  create(context) {
    return {
      Program() {
        const today = todayUtc();
        for (const comment of context.sourceCode.getAllComments()) {
          const banned = BANNED_DIRECTIVE.exec(comment.value);
          if (banned !== null) {
            context.report({
              node: comment,
              messageId: "banned",
              data: { directive: banned[1] ?? "ignore" },
            });
            continue;
          }
          const directive = readDirective(comment);
          if (directive === null) continue;
          const [rules = "", description = ""] = directive.rest.split(/(?:^|\s)--(?:\s|$)/u, 2);
          if (directive.name !== "@ts-expect-error" && rules.trim() === "") {
            context.report({
              node: comment,
              messageId: "blanket",
              data: { directive: directive.name },
            });
            continue;
          }
          const metadata = METADATA.exec(
            directive.name === "@ts-expect-error" ? directive.rest : description,
          );
          const expires = metadata?.groups?.["expires"];
          if (expires === undefined) {
            context.report({
              node: comment,
              messageId: "missingMetadata",
              data: { directive: directive.name },
            });
          } else if (!isCalendarDate(expires)) {
            context.report({ node: comment, messageId: "invalidDate", data: { expires } });
          } else if (expires < today) {
            context.report({ node: comment, messageId: "expired", data: { expires } });
          }
        }
      },
    };
  },
});
