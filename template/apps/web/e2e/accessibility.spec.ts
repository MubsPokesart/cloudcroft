import { AxeBuilder } from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function violations(page: Page): Promise<string[]> {
  const { violations: found } = await new AxeBuilder({ page }).analyze();
  return found.flatMap(({ id, help, nodes }) =>
    nodes.map((node) => `${id}: ${help} at ${node.target.join(" ")}`),
  );
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`has no detectable accessibility problems in the ${colorScheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("status")).toHaveText("Hello, world!");
    expect(await violations(page)).toStrictEqual([]);

    await page.getByRole("button", { name: "Save greeting" }).click();
    await expect(page.getByText("Greeting saved")).toBeVisible();
    expect(await violations(page)).toStrictEqual([]);
  });
}

test("shows a visible focus outline on every control reached by keyboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toHaveText("Hello, world!");

  for (const control of [
    page.getByRole("link", { name: "croft" }),
    page.getByRole("button", { name: "Switch to dark theme" }),
    page.getByRole("textbox", { name: "Name" }),
    page.getByRole("button", { name: "Save greeting" }),
  ]) {
    await page.keyboard.press("Tab");
    await expect(control).toBeFocused();
    await expect(control).toHaveCSS("outline-style", "solid");
    await expect(control).toHaveCSS("outline-width", "2px");
  }
});
