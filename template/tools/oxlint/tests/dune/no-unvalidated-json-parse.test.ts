import { RuleTester } from "oxlint/plugins-dev";

import { noUnvalidatedJsonParseRule } from "../../dune/rules/no-unvalidated-json-parse.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const error = { messageId: "jsonParse" };
const app = "/repo/apps/api/src/routes/greetings.ts";

tester.run("dune/no-unvalidated-json-parse", noUnvalidatedJsonParseRule, {
  valid: [
    { code: "const user = parseJson(UserSchema, text);", filename: app },
    { code: "const text = JSON.stringify(user);", filename: app },
    { code: "const JSON = { parse: (t: string) => t }; JSON.parse('x');", filename: app },
    { code: "const v = JSON.parse(text);", filename: "/repo/packages/core/src/schema/boundary.ts" },
  ],
  invalid: [
    { code: "const v = JSON.parse(text);", filename: app, errors: [error] },
    { code: "const v = JSON['parse'](text);", filename: app, errors: [error] },
    { code: "const parse = JSON.parse;", filename: app, errors: [error] },
  ],
});
