import { RuleTester } from "oxlint/plugins-dev";

import { noAsCastsRule } from "../../dune/rules/no-as-casts.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const error = { messageId: "cast" };

tester.run("dune/no-as-casts", noAsCastsRule, {
  valid: [
    "const sizes = ['sm', 'md'] as const;",
    "const config = { mode: 'dark' } as const;",
    "const value = { a: 1 } satisfies Record<string, number>;",
    "const value = <const>['a'];",
    "const user = parseBoundary(UserSchema, input);",
  ],
  invalid: [
    { code: "const user = input as User;", errors: [error] },
    { code: "const user = input as unknown as User;", errors: [error, error] },
    { code: "const user = <User>input;", errors: [error] },
    { code: "const count = (value as number) + 1;", errors: [error] },
    { code: "const items = list as Array<string>;", errors: [error] },
  ],
});
