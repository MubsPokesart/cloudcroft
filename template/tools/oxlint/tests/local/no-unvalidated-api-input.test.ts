import { RuleTester } from "oxlint/plugins-dev";

import { noUnvalidatedApiInputRule } from "../../local/rules/no-unvalidated-api-input.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const error = { messageId: "rawInput" };
const route = "/repo/apps/api/src/routes/notes.ts";

tester.run("local/no-unvalidated-api-input", noUnvalidatedApiInputRule, {
  valid: [
    {
      code: "app.post('/', zValidator('json', S), (c) => c.json(c.req.valid('json')));",
      filename: route,
    },
    { code: "const body = await response.json();", filename: route },
    { code: "const path = c.req.path;", filename: route },
    { code: "await c.req.json();", filename: "/repo/apps/api/src/routes/notes.test.ts" },
    { code: "await c.req.json();", filename: "/repo/apps/web/src/features/notes/api.ts" },
  ],
  invalid: [
    { code: "const body = await c.req.json();", filename: route, errors: [error] },
    { code: "const body = await c.req.json<Note>();", filename: route, errors: [error] },
    { code: "const id = ctx.req.param('id');", filename: route, errors: [error] },
    { code: "const q = c.req['query']('q');", filename: route, errors: [error] },
    {
      code: "const form = await c.req.parseBody();",
      filename: "C:\\repo\\apps\\api\\src\\routes\\notes.ts",
      errors: [error],
    },
  ],
});
