import { defineRule } from "@oxlint/plugins";

import { isInside } from "../shared/paths.ts";

const REPLACEMENTS = new Map([
  ["button", "Button"],
  ["input", "Input"],
  ["select", "Select"],
  ["textarea", "Textarea"],
  ["a", "Link"],
]);
const ALLOWED_DIRECTORIES = ["packages/ui"];

/** Ban raw interactive HTML elements outside the design-system package. */
export const noRawUiElementsRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description: "Disallow raw <button>/<input>/<select>/<textarea>/<a> outside packages/ui.",
    },
    messages: {
      rawElement:
        "Raw `<{{element}}>` is banned outside packages/ui (AGENTS.md: dune/no-raw-ui-elements). Use `{{replacement}}` from `@croft/ui` so focus, motion and tokens stay consistent.",
    },
  },
  create(context) {
    if (isInside(context.filename, ALLOWED_DIRECTORIES)) return {};
    return {
      JSXOpeningElement(node) {
        if (node.name.type !== "JSXIdentifier") return;
        const replacement = REPLACEMENTS.get(node.name.name);
        if (replacement === undefined) return;
        context.report({
          node,
          messageId: "rawElement",
          data: { element: node.name.name, replacement },
        });
      },
    };
  },
});
