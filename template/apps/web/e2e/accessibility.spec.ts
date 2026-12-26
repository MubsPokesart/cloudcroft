import { AxeBuilder } from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, test } from "./journey.ts";

async function violations(page: Page, skippedRules: string[] = []): Promise<string[]> {
  // Half-faded text would be reported as low contrast.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
  const { violations: found } = await new AxeBuilder({ page }).disableRules(skippedRules).analyze();
  return found.flatMap(({ id, help, nodes }) =>
    nodes.map((node) => `${id}: ${help} at ${node.target.join(" ")}`),
  );
}

const THEMES = [
  { colorScheme: "light", title: /The Most Asked TypeScript Questions/u },
  { colorScheme: "dark", title: /Show HN: Sosumi\.ai/u },
] as const;

// Each theme saves its own story because all journeys share one running API.
for (const { colorScheme, title } of THEMES) {
  test(`has no detectable accessibility problems in the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByText("Search is required.")).toBeVisible();
    expect(await violations(page)).toStrictEqual([]);

    await page.goto("/?q=typescript");
    const row = page.getByRole("listitem").filter({ hasText: title });
    await row.getByRole("button", { name: /^(?:Save|Edit saved) story/u }).click();
    const dialog = page.getByRole("dialog", { name: "Save story" });
    await expect(dialog).toBeVisible();
    expect(await violations(page)).toStrictEqual([]);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Story saved")).toBeVisible();
    expect(await violations(page)).toStrictEqual([]);

    await page.goto("/saved");
    await row.getByRole("button", { name: /^More actions/u }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    // An open menu sits at the end of <body>, outside the landmarks "region" looks for.
    expect(await violations(page, ["region"])).toStrictEqual([]);
    await page.getByRole("menuitem", { name: "Remove" }).click();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    expect(await violations(page)).toStrictEqual([]);
    await page.getByRole("button", { name: "Remove story" }).click();
    await expect(row).toBeHidden();
    expect(await violations(page)).toStrictEqual([]);
  });
}

test("shows a visible focus outline on every control reached by keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const control of [
    page.getByRole("link", { name: "croft" }),
    page.getByRole("link", { name: "Saved" }),
    page.getByRole("button", { name: "Switch to dark theme" }),
    page.getByRole("textbox", { name: "Topic" }),
    page.getByRole("button", { name: "Search" }),
    page.getByRole("switch", { name: "Open stories in a new tab" }),
  ]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    await expect(control).toHaveCSS("outline-width", "2px");
  }
});
