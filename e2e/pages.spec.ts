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

const SCREENS = {
  phone: { viewport: { width: 360, height: 740 }, isMobile: true, hasTouch: true },
  laptop: { viewport: { width: 1280, height: 800 } },
};

for (const [screen, device] of Object.entries(SCREENS)) {
  for (const colorScheme of ["light", "dark"] as const) {
    test.describe(`${screen}, ${colorScheme}`, () => {
      test.use({ ...device, colorScheme, contextOptions: { reducedMotion: "reduce" } });

      for (const address of [...PAGES, ...STATES]) {
        const name = `${address.replaceAll(/\W+/gu, "-").replaceAll(/^-|-$/gu, "") || "home"}-${screen}-${colorScheme}`;

        test(`${address} looks right`, async ({ page }) => {
          await page.goto(address);
          await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
          await page.waitForLoadState("networkidle");
          await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });

          const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
          );
          expect(overflow, "pixels wider than the screen").toBe(0);
          // Off by default in axe: controls too small or too close together to tap.
          const axe = new AxeBuilder({ page }).options({
            rules: { "target-size": { enabled: true } },
          });
          const { violations } = await axe.analyze();
          expect(violations.map(({ help, nodes }) => [help, nodes.map((n) => n.html)])).toEqual([]);

          if (screen !== "phone") return;
          const small = await page
            .locator(
              "input:not([type=checkbox], [type=radio]):visible, textarea:visible, select:visible",
            )
            .evaluateAll(
              (fields) =>
                fields.filter((field) => Number.parseFloat(getComputedStyle(field).fontSize) < 16)
                  .length,
            );
          expect(small, "text boxes under 16px, which make an iPhone zoom in").toBe(0);
        });
      }
    });
  }
}
