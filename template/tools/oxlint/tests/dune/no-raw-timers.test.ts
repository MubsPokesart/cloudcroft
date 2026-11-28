import { RuleTester } from "oxlint/plugins-dev";

import { noRawTimersRule } from "../../dune/rules/no-raw-timers.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const error = { messageId: "rawTimer" };
const app = "/repo/apps/web/src/features/x/poll.ts";

tester.run("dune/no-raw-timers", noRawTimersRule, {
  valid: [
    { code: "await sleep(100, signal);", filename: app },
    { code: "clearTimeout(handle);", filename: app },
    { code: "const setTimeout = (fn: () => void) => fn(); setTimeout(() => {});", filename: app },
    { code: "setTimeout(() => {}, 10);", filename: "/repo/packages/core/src/timers/timers.ts" },
    { code: "requestAnimationFrame(() => {});", filename: "/repo/packages/ui/src/toast.tsx" },
  ],
  invalid: [
    { code: "setTimeout(() => {}, 10);", filename: app, errors: [error] },
    { code: "setInterval(() => {}, 10);", filename: app, errors: [error] },
    { code: "requestAnimationFrame(() => {});", filename: app, errors: [error] },
    { code: "requestIdleCallback(() => {});", filename: app, errors: [error] },
    { code: "window.setTimeout(() => {}, 10);", filename: app, errors: [error] },
    {
      name: "core outside timers",
      code: "globalThis.setTimeout(() => {}, 10);",
      filename: "/repo/packages/core/src/http/request.ts",
      errors: [error],
    },
  ],
});
