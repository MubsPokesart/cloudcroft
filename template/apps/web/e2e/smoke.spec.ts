import { expect, test } from "./journey.ts";

test("toggles dark mode and keeps it across reloads", async ({ page }) => {
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).not.toHaveClass(/\bdark\b/u);

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(html).toHaveClass(/\bdark\b/u);

  await page.reload();
  await expect(html).toHaveClass(/\bdark\b/u);
  await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();
});

test("keeps settings in step across tabs", async ({ page, context }) => {
  await page.goto("/");
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/u);
});

test("still works when the browser blocks storage", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(globalThis, "localStorage", {
      get: () => {
        throw new DOMException("Blocked", "SecurityError");
      },
    });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/\bdark\b/u);

  const newTab = page.getByRole("switch", { name: "Open stories in a new tab" });
  await newTab.click();
  await expect(newTab).toBeChecked();
  await expect(page.getByText("This browser is blocking storage")).toBeVisible();
});

test("ships without dev-only routes", async ({ page }) => {
  await page.goto("/showcase");

  await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link")).toHaveCount(2);
});
