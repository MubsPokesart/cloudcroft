import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

function isConstAssertion(annotation: ESTree.TSType): boolean {
  return (
    annotation.type === "TSTypeReference" &&
    annotation.typeName.type === "Identifier" &&
    annotation.typeName.name === "const"
  );
}

/** Ban `as` / angle-bracket type assertions, except `as const`. */
export const noAsCastsRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow type assertions (`x as T`, `<T>x`) except `as const`.",
    },
    messages: {
      cast: "Type assertions are banned (AGENTS.md: dune/no-as-casts). Parse unknown input with `parseBoundary` / `assertBoundary` from `@croft/core/schema`, narrow with a type guard, use `satisfies`, or fix the source type. Only `as const` is allowed.",
    },
  },
  create(context) {
    return {
      TSAsExpression(node) {
        if (!isConstAssertion(node.typeAnnotation)) context.report({ node, messageId: "cast" });
      },
      TSTypeAssertion(node) {
        if (!isConstAssertion(node.typeAnnotation)) context.report({ node, messageId: "cast" });
      },
    };
  },
});
