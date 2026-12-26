import { defineConfig, devices } from "@playwright/test";

const isCi = process.env["CI"] !== undefined;
const WEB_URL = "http://localhost:4173";
const HACKER_NEWS_URL = "http://localhost:8790";
const API_URL = "http://localhost:8788";

/**
 * Smoke journeys run against the production build (`vite preview`) so they prove what ships,
 * including that `src/dev/**` routes are stripped. The API runs alongside via its `start` script.
 * Its ports differ from those of `bun run dev`, and no running server is reused.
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
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "bun run --cwd ../api start",
      env: { PORT: "8788", HN_API_URL: HACKER_NEWS_URL },
      url: `${API_URL}/api/health`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      // Not `dist`: this build calls localhost and must never be published.
      command: "bun run build --outDir e2e/dist && bun run preview --outDir e2e/dist",
      env: { API_TARGET: API_URL, VITE_API_URL: WEB_URL },
      url: WEB_URL,
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
