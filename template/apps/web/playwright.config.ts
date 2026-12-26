import { defineConfig, devices } from "@playwright/test";

const isCi = process.env["CI"] !== undefined;
const WEB_URL = "http://localhost:4173";
const HACKER_NEWS_URL = "http://localhost:8790";

/**
 * Smoke journeys run against the production build (`vite preview`) so they prove what ships,
 * including that `src/dev/**` routes are stripped. The API runs alongside via its `start` script.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCi,
  retries: isCi ? 1 : 0,
  reporter: isCi ? [["github"], ["list"]] : "list",
  use: {
    baseURL: WEB_URL,
    colorScheme: "light",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "bun ../api/src/stories/hacker-news.stand-in.ts",
      url: HACKER_NEWS_URL,
      reuseExistingServer: !isCi,
      timeout: 30_000,
    },
    {
      command: "bun run --cwd ../api start",
      env: { HN_API_URL: HACKER_NEWS_URL },
      url: "http://localhost:8787/api/health",
      reuseExistingServer: !isCi,
      timeout: 30_000,
    },
    {
      command: "bun run build && bun run preview",
      url: WEB_URL,
      reuseExistingServer: !isCi,
      timeout: 120_000,
    },
  ],
});
