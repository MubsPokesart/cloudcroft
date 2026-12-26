import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";

const API_TARGET = process.env["API_TARGET"] ?? `http://localhost:${process.env["PORT"] ?? "8787"}`;
const DEV_ROUTES = path.resolve(import.meta.dirname, "src/dev/routes.tsx");
const PLUGIN_NAME = "croft:strip-dev-routes";
const DEV_ROUTES_STUB = `\0${PLUGIN_NAME}`;

/**
 * Production builds swap `src/dev/routes.tsx` for an empty registry so no `src/dev/**` module
 * (showcase, prototypes) is ever emitted. `bundle-budget.ts` asserts this on the manifest.
 */
function stripDevRoutes(): Plugin {
  return {
    name: PLUGIN_NAME,
    apply: "build",
    enforce: "pre",
    async resolveId(source, importer, options) {
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved !== null && path.resolve(resolved.id) === DEV_ROUTES ? DEV_ROUTES_STUB : null;
    },
    load(id) {
      return id === DEV_ROUTES_STUB
        ? "export function createDevRegistry() { return { routes: [], links: [] }; }"
        : null;
    },
  };
}

export default defineConfig({
  plugins: [
    stripDevRoutes(),
    // Writes `src/routeTree.gen.ts` from `src/routes/` and loads each page only when visited.
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
      quoteStyle: "double",
      semicolons: true,
    }),
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss(),
  ],
  build: {
    manifest: true,
    target: "es2023",
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: { "/api": API_TARGET },
  },
  preview: {
    port: 4173,
    strictPort: true,
    proxy: { "/api": API_TARGET },
  },
});
