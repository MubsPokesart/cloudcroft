// Folder walls. Every rule message names the fix; see AGENTS.md "Walls".
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "Circular imports are banned. Extract the shared piece into a module both sides import.",
      from: {},
      to: { circular: true },
    },
    {
      name: "packages-no-app-imports",
      severity: "error",
      comment:
        "packages/* are reusable and cannot import apps/*. Move the code into the package or pass it in.",
      from: { path: "^packages/" },
      to: { path: "^apps/" },
    },
    {
      name: "core-no-ui-imports",
      severity: "error",
      comment:
        "packages/core is UI-free and cannot import packages/ui. Move the shared logic into core.",
      from: { path: "^packages/core/" },
      to: { path: "^packages/ui/" },
    },
    {
      name: "contracts-stay-plain",
      severity: "error",
      comment:
        "packages/contracts holds schemas only and imports nothing but zod. Move the helper out or inline it.",
      from: { path: "^packages/contracts/src/", pathNot: "\\.test\\.ts$" },
      to: { pathNot: "^packages/contracts/src/|(^|/)node_modules/zod/" },
    },
    {
      name: "packages-no-contracts-imports",
      severity: "error",
      comment:
        "packages/core and packages/ui are generic and cannot import app schemas. Take the schema as an argument.",
      from: { path: "^packages/(core|ui)/" },
      to: { path: "^packages/contracts/" },
    },
    {
      name: "web-api-wall",
      severity: "error",
      comment:
        "apps/web reaches apps/api only through apps/web/src/api/client.ts. Use `apiClient` from there.",
      from: { path: "^apps/web/", pathNot: "^apps/web/src/api/client\\.ts$" },
      to: { path: "^apps/api/" },
    },
    {
      name: "web-api-type-only",
      severity: "error",
      comment:
        "apps/web/src/api/client.ts may import apps/api with `import type` only; runtime code stays on the server.",
      from: { path: "^apps/web/src/api/client\\.ts$" },
      to: { path: "^apps/api/", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "features-stay-separate",
      severity: "error",
      comment:
        "A feature cannot import another feature. Move shared code to apps/web/src/shared or packages/core.",
      from: { path: "^apps/web/src/features/([^/]+)/" },
      to: { path: "^apps/web/src/features/", pathNot: "^apps/web/src/features/$1/" },
    },
    {
      name: "no-prod-import-dev",
      severity: "error",
      comment:
        "Production code cannot import apps/web/src/dev/**. Register dev pages through src/dev-registry.ts.",
      from: {
        pathNot: ["^apps/web/src/dev/", "^apps/web/src/dev-registry\\.ts$"],
      },
      to: { path: "^apps/web/src/dev/" },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      comment: "Import cannot be resolved, so the walls above cannot see it. Fix the specifier.",
      from: {},
      to: { couldNotResolve: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "(^|/)(dist|\\.turbo)/" },
    tsPreCompilationDeps: true,
    combinedDependencies: false,
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "types", "default"],
      extensions: [".ts", ".tsx", ".js", ".mjs", ".cjs", ".json"],
      mainFields: ["module", "main", "types"],
    },
    reporterOptions: {
      text: { highlightFocused: true },
    },
  },
};
