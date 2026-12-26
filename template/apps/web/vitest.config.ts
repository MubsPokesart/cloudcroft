import babel from "@rolldown/plugin-babel";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // The build runs the React Compiler, which can change behavior, so the tests do too.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  test: {
    environment: "happy-dom",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
