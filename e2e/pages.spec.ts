import { AxeBuilder } from "@axe-core/playwright";
import { readdirSync } from "node:fs";
import { expect, test } from "./test.ts";

/**
 * Opens every page in src/pages on a phone and a laptop, light and dark, and leaves pictures in
 * screenshots/. A new page is picked up by itself. Add an address here to see a state that needs one.
 */
const STATES = ["/?q=typescript", "/?q=nothing"];

const PAGES = readdirSync("src/pages", { recursive: true, encoding: "utf8" })
  .filter((file) => file.endsWith(".tsx") && !/__root|\$/u.test(file))
  .map((file) => `/${file.replaceAll("\\", "/").replace(/(?:\/?index)?\.tsx$/u, "")}`);

const SCREENS = { phone: { width: 360, height: 740 }, laptop: { width: 1280, height: 800 } };

for (const address of [...PAGES, ...STATES]) {
  for (const [screen, viewport] of Object.entries(SCREENS)) {
    for (const colorScheme of ["light", "dark"] as const) {
      const name = `${address.replaceAll(/\W+/gu, "-").replaceAll(/^-|-$/gu, "") || "home"}-${screen}-${colorScheme}`;

      test(`${address} looks right: ${screen}, ${colorScheme}`, async ({ page }) => {
        await page.setViewportSize(viewport);
        await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
        await page.goto(address);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await page.waitForLoadState("networkidle");
        await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });

        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, "pixels wider than the screen").toBe(0);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map(({ help, nodes }) => [help, nodes.map((n) => n.html)])).toEqual([]);
      });
    }
  }
}
