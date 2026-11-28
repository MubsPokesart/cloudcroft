import type { ESTree, Scope, SourceCode } from "@oxlint/plugins";

const GLOBAL_OBJECTS = new Set(["window", "globalThis", "self"]);

function hasLocalBinding(sourceCode: SourceCode, node: ESTree.Node, name: string): boolean {
  let scope: Scope | null = sourceCode.getScope(node);
  while (scope !== null) {
    const variable = scope.set.get(name);
    if (variable !== undefined) return variable.defs.length > 0;
    scope = scope.upper;
  }
  return false;
}

function isUnshadowedGlobal(
  sourceCode: SourceCode,
  node: ESTree.Node,
  names: ReadonlySet<string>,
): boolean {
  return (
    node.type === "Identifier" &&
    names.has(node.name) &&
    !hasLocalBinding(sourceCode, node, node.name)
  );
}

function readStaticPropertyName(node: ESTree.MemberExpression): string | null {
  if (!node.computed && node.property.type === "Identifier") return node.property.name;
  if (node.computed && node.property.type === "Literal") return String(node.property.value);
  return null;
}

/**
 * Resolve the global name an expression refers to (`fetch`, `window.fetch`, `globalThis["fetch"]`),
 * or `null` when it is a local binding or a non-global access.
 */
export function readGlobalName(
  sourceCode: SourceCode,
  node: ESTree.Node,
  names: ReadonlySet<string>,
): string | null {
  if (node.type === "Identifier") {
    return isUnshadowedGlobal(sourceCode, node, names) ? node.name : null;
  }
  if (node.type !== "MemberExpression") return null;
  const property = readStaticPropertyName(node);
  if (property === null || !names.has(property)) return null;
  return isUnshadowedGlobal(sourceCode, node.object, GLOBAL_OBJECTS) ? property : null;
}

/** Reports whether a member expression reads `<object>.<property>` on an unshadowed global object. */
export function isGlobalMember(
  sourceCode: SourceCode,
  node: ESTree.MemberExpression,
  objectName: string,
  propertyNames: ReadonlySet<string> | null,
): boolean {
  if (!isUnshadowedGlobal(sourceCode, node.object, new Set([objectName]))) return false;
  if (propertyNames === null) return true;
  const property = readStaticPropertyName(node);
  return property !== null && propertyNames.has(property);
}
