import devServer from "@hono/vite-dev-server";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    // Turns each file in src/pages into a page, loaded only when visited.
    tanstackRouter({
      routesDirectory: "src/pages",
      generatedRouteTree: "src/routeTree.gen.ts",
      autoCodeSplitting: true,
      quoteStyle: "double",
      semicolons: true,
    }),
    react(),
    tailwindcss(),
    // `bun run dev` answers /api itself, so there is one port and one process to run.
    devServer({
      entry: "src/server/app.ts",
      exclude: [/^\/(?!api\/)/u],
      injectClientScript: false,
    }),
  ],
  resolve: { tsconfigPaths: true },
  test: { include: ["src/**/*.test.{ts,tsx}"] },
});
