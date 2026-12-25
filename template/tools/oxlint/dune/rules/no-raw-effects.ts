import { defineRule } from "@oxlint/plugins";

import { isInside } from "../shared/paths.ts";

const RAW_EFFECTS = new Set(["useEffect", "useLayoutEffect"]);
const REACT_MODULES = new Set(["react"]);
const ALLOWED_DIRECTORIES = ["packages/core/src/react", "packages/ui"];

/** Ban raw React effects outside the approved effect wrappers in `@croft/core` and `@croft/ui`. */
export const noRawEffectsRule = defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow useEffect/useLayoutEffect outside packages/core/src/react and packages/ui.",
    },
    messages: {
      rawEffect:
        "`{{name}}` is banned here (AGENTS.md: dune/no-raw-effects). Fetch with TanStack Query (`useApiQuery`), load in a TanStack Router loader, derive during render, or use `useMountEffect` / `useExternalSyncEffect` from `@croft/core/react`.",
    },
  },
  create(context) {
    if (isInside(context.filename, ALLOWED_DIRECTORIES)) return {};
    return {
      ImportSpecifier(node) {
        if (node.parent.type !== "ImportDeclaration") return;
        if (!REACT_MODULES.has(node.parent.source.value)) return;
        const imported =
          node.imported.type === "Identifier" ? node.imported.name : node.imported.value;
        if (RAW_EFFECTS.has(imported)) {
          context.report({ node, messageId: "rawEffect", data: { name: imported } });
        }
      },
      MemberExpression(node) {
        if (node.computed || node.property.type !== "Identifier") return;
        if (!RAW_EFFECTS.has(node.property.name)) return;
        if (node.object.type !== "Identifier" || node.object.name !== "React") return;
        context.report({ node, messageId: "rawEffect", data: { name: node.property.name } });
      },
    };
  },
});
