import { RuleTester } from "oxlint/plugins-dev";

import { strictSuppressionFormatRule } from "../../dune/rules/strict-suppression-format.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const today = new Date().toISOString().slice(0, 10);
const meta = (expires: string) =>
  `reason: vendor types lag | expires: ${expires} | approved-by: @alice`;
const errorOf = (messageId: string) => ({ messageId });

tester.run("dune/strict-suppression-format", strictSuppressionFormatRule, {
  valid: [
    "// a normal comment mentioning ts-ignore in prose\nconst a = 1;",
    `// oxlint-disable-next-line no-console -- ${meta("2999-12-31")}\nconsole.log(1);`,
    `/* oxlint-disable no-console, eqeqeq -- ${meta("2999-12-31")} */`,
    `// eslint-disable-line no-console -- ${meta("2999-12-31")}`,
    `// @ts-expect-error -- ${meta("2999-12-31")}\nconst n: number = 'x';`,
    `// @ts-expect-error ${meta("2999-12-31")}\nconst n: number = 'x';`,
    {
      name: "expiry date of today is still valid",
      code: `// oxlint-disable-next-line no-console -- ${meta(today)}\nconsole.log(1);`,
    },
    {
      name: "team handle approver",
      code: "// oxlint-disable-next-line no-console -- reason: x | expires: 2999-01-01 | approved-by: @acme/platform\nconsole.log(1);",
    },
    "// oxlint-enable no-console",
  ],
  invalid: [
    { code: "// @ts-ignore\nconst n: number = 'x';", errors: [errorOf("banned")] },
    { code: "// @ts-nocheck\nconst n = 1;", errors: [errorOf("banned")] },
    { code: "/* @ts-ignore */\nconst n = 1;", errors: [errorOf("banned")] },
    {
      code: "// oxlint-disable-next-line no-console\nconsole.log(1);",
      errors: [errorOf("missingMetadata")],
    },
    {
      name: "reason without approval",
      code: "// oxlint-disable-next-line no-console -- reason: debugging\nconsole.log(1);",
      errors: [errorOf("missingMetadata")],
    },
    {
      name: "missing expiry",
      code: "// oxlint-disable-next-line no-console -- reason: x | approved-by: @alice\nconsole.log(1);",
      errors: [errorOf("missingMetadata")],
    },
    {
      name: "approver without @handle",
      code: "// oxlint-disable-next-line no-console -- reason: x | expires: 2999-01-01 | approved-by: alice\nconsole.log(1);",
      errors: [errorOf("missingMetadata")],
    },
    { code: "// @ts-expect-error\nconst n: number = 'x';", errors: [errorOf("missingMetadata")] },
    {
      name: "blanket disable without rule names",
      code: `// oxlint-disable-next-line -- ${meta("2999-12-31")}\nconsole.log(1);`,
      errors: [errorOf("blanket")],
    },
    { code: "/* eslint-disable */", errors: [errorOf("blanket")] },
    {
      name: "expired suppression",
      code: `// oxlint-disable-next-line no-console -- ${meta("2000-01-01")}\nconsole.log(1);`,
      errors: [errorOf("expired")],
    },
    {
      name: "expired ts-expect-error",
      code: `// @ts-expect-error -- ${meta("2020-06-30")}\nconst n: number = 'x';`,
      errors: [errorOf("expired")],
    },
    {
      name: "impossible calendar date",
      code: `// oxlint-disable-next-line no-console -- ${meta("2999-02-30")}\nconsole.log(1);`,
      errors: [errorOf("invalidDate")],
    },
  ],
});
