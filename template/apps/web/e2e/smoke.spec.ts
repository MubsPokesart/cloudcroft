import { expect, test, type Page } from "@playwright/test";

const PROBLEM_TYPES = new Set(["error", "warning", "assert"]);

/** Collects console errors/warnings and uncaught page errors for the whole test. */
function trackProblems(page: Page): readonly string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (PROBLEM_TYPES.has(message.type())) problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
  return problems;
}

test("renders the home page with a live API greeting and no console or page errors", async ({
  page,
}) => {
  const problems = trackProblems(page);
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Welcome to croft");
  await expect(page.getByRole("status")).toHaveText("Hello, world!");
  await page.waitForLoadState("networkidle");
  expect(problems).toStrictEqual([]);
});

test("toggles dark mode and keeps it across reloads", async ({ page }) => {
  const problems = trackProblems(page);
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/u);

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(html).toHaveClass(/\bdark\b/u);

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/u);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
  expect(problems).toStrictEqual([]);
});

test("completes the greeting journey with only the keyboard", async ({ page }) => {
  const problems = trackProblems(page);
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Hello, world!");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "croft" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeFocused();
  await page.keyboard.press("Tab");
  const name = page.getByRole("textbox", { name: "Name" });
  await expect(name).toBeFocused();

  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("Ada");
  await expect(page.getByRole("status")).toHaveText("Hello, Ada!");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Save greeting" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Greeting saved")).toBeVisible();
  expect(problems).toStrictEqual([]);
});

test("ships without dev-only routes", async ({ page }) => {
  await page.goto("/showcase");

  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link")).toHaveCount(1);
});
