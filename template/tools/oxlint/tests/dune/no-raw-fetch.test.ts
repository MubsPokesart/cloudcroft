import { RuleTester } from "oxlint/plugins-dev";

import { noRawFetchRule } from "../../dune/rules/no-raw-fetch.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const error = { messageId: "rawFetch" };
const feature = "/repo/apps/web/src/features/x/api.ts";

tester.run("dune/no-raw-fetch", noRawFetchRule, {
  valid: [
    { code: "apiClient.api.greetings.$get({ query: {} });", filename: feature },
    { code: "const fetch = (url: string) => url; fetch('/x');", filename: feature },
    { code: "function load(fetch: () => void) { fetch(); }", filename: feature },
    { code: "await fetch('/x');", filename: "/repo/packages/core/src/http/request.ts" },
    { code: "await fetch('/x');", filename: "C:\\repo\\apps\\web\\src\\api\\client.ts" },
  ],
  invalid: [
    { name: "global fetch", code: "await fetch('/api');", filename: feature, errors: [error] },
    {
      name: "window.fetch",
      code: "await window.fetch('/api');",
      filename: feature,
      errors: [error],
    },
    {
      name: "globalThis computed fetch",
      code: "await globalThis['fetch']('/api');",
      filename: feature,
      errors: [error],
    },
    {
      name: "XMLHttpRequest",
      code: "const request = new XMLHttpRequest();",
      filename: feature,
      errors: [error],
    },
    {
      name: "api route outside the web bridge",
      code: "await fetch('/x');",
      filename: "/repo/apps/api/src/routes/greetings.ts",
      errors: [error],
    },
  ],
});
