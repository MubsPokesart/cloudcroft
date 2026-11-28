import { RuleTester } from "oxlint/plugins-dev";

import { noHardcodedApiPathsRule } from "../../local/rules/no-hardcoded-api-paths.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const error = { messageId: "hardcodedPath" };
const feature = "/repo/apps/web/src/features/greeting/api.ts";

tester.run("local/no-hardcoded-api-paths", noHardcodedApiPathsRule, {
  valid: [
    { code: "apiClient.api.greetings.$get({ query: { name } });", filename: feature },
    { code: "const docs = '/apiary';", filename: feature },
    { code: "const path = '/showcase';", filename: feature },
    { code: "const base = '/api';", filename: "/repo/apps/web/src/api/client.ts" },
    { code: "app.get('/api/health', handler);", filename: "/repo/apps/api/src/routes/health.ts" },
    {
      code: "page.route('/api/greetings', fulfill);",
      filename: "/repo/apps/web/e2e/smoke.spec.ts",
    },
  ],
  invalid: [
    { code: "await requestJson('/api/greetings');", filename: feature, errors: [error] },
    { code: "const url = `/api/greetings?name=${name}`;", filename: feature, errors: [error] },
    {
      code: "const root = '/api';",
      filename: "C:\\repo\\apps\\web\\src\\routes\\index.tsx",
      errors: [error],
    },
  ],
});
