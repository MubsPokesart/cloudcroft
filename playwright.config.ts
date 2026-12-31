import { defineConfig, devices } from "@playwright/test";

const isCi = process.env["CI"] !== undefined;
const env = { DATABASE_PATH: ":memory:", HN_API_URL: "http://localhost:4174" };

/** Runs what ships, `bun run start`, with an empty database. Also starts `bun run dev`, once. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: isCi,
  reporter: isCi ? "github" : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://localhost:4173",
    trace: "retain-on-failure",
  },
  webServer: [
    { command: "bun e2e/hacker-news.ts", url: "http://localhost:4174" },
    { command: "bun run start", url: "http://localhost:4173", env: { ...env, PORT: "4173" } },
    { command: "bun run dev --port 4175 --strictPort", url: "http://localhost:4175", env },
  ],
});
