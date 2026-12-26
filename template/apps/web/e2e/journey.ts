import { expect, test as base } from "@playwright/test";

const PROBLEM_TYPES = new Set(["error", "warning", "assert"]);

/** Fails every journey on a console error, console warning or uncaught page error. */
export const test = base.extend<{ problems: string[] }>({
  problems: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on("console", (message) => {
        if (PROBLEM_TYPES.has(message.type())) {
          problems.push(`${message.type()}: ${message.text()}`);
        }
      });
      page.on("pageerror", (error) => problems.push(`pageerror: ${error.message}`));
      await use(problems);
      expect(problems).toStrictEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
