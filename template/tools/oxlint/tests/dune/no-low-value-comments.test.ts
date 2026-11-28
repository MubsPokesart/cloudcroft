import { RuleTester } from "oxlint/plugins-dev";

import { noLowValueCommentsRule } from "../../dune/rules/no-low-value-comments.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const errorOf = (messageId: string) => ({ messageId });
const app = "/repo/apps/web/src/features/x/view.ts";

tester.run("dune/no-low-value-comments", noLowValueCommentsRule, {
  valid: [
    {
      name: "explains why",
      code: "// Base UI re-renders on hover, so memoize the handler identity.\nconst onHover = makeHandler();",
      filename: app,
    },
    { code: "// TODO(#123): drop once the API ships pagination.\nconst page = 1;", filename: app },
    {
      name: "three-line run is fine",
      code: "// one reason\n// two reason\n// three reason\nconst a = 1;",
      filename: app,
    },
    {
      name: "short JSDoc anywhere",
      code: "/** Debounce window for search input; matches design spec. */\nconst delay = 300;",
      filename: app,
    },
    {
      name: "long JSDoc on exported packages API",
      code: "/**\n * Parse untrusted input.\n * @param schema - the zod schema\n * @param input - raw value\n * @returns typed value\n */\nexport function parse() {}",
      filename: "/repo/packages/core/src/schema/boundary.ts",
    },
    {
      name: "directives are not comments to judge",
      code: "// oxlint-disable-next-line no-console -- reason: a | expires: 2999-01-01 | approved-by: @a\nconsole.log(1);",
      filename: app,
    },
    { code: "/*! license header kept verbatim\n * line\n * line\n * line\n */", filename: app },
    {
      name: "comment words not all in code",
      code: "// clamp so the toast never covers the header\nconst offset = 64;",
      filename: app,
    },
  ],
  invalid: [
    {
      name: "commented-out statement",
      code: "// const user = getUser();\nconst a = 1;",
      filename: app,
      errors: [errorOf("commentedOutCode")],
    },
    {
      name: "commented-out call",
      code: "// doThing(a, b)\nconst a = 1;",
      filename: app,
      errors: [errorOf("commentedOutCode")],
    },
    {
      name: "commented-out import",
      code: "// import { x } from './x';\nconst a = 1;",
      filename: app,
      errors: [errorOf("commentedOutCode")],
    },
    {
      name: "commented-out JSX",
      code: "/* <Button onClick={go} /> */\nconst a = 1;",
      filename: app,
      errors: [errorOf("commentedOutCode")],
    },
    {
      name: "restates next line",
      code: "// get the user\nconst user = getUser();",
      filename: app,
      errors: [errorOf("restating")],
    },
    {
      name: "filler phrasing",
      code: "// This function handles the click\nfunction onClick() {}",
      filename: app,
      errors: [errorOf("restating")],
    },
    {
      name: "four-line line-comment run",
      code: "// one reason\n// two reason\n// three reason\n// four reason\nconst a = 1;",
      filename: app,
      errors: [errorOf("tooLong")],
    },
    {
      name: "long block comment",
      code: "/*\n one\n two\n three\n four\n*/\nconst a = 1;",
      filename: app,
      errors: [errorOf("tooLong")],
    },
    {
      name: "long JSDoc outside packages",
      code: "/**\n * one\n * two\n * three\n * four\n */\nexport function f() {}",
      filename: app,
      errors: [errorOf("tooLong")],
    },
    {
      name: "long JSDoc in packages on a non-exported symbol",
      code: "/**\n * one\n * two\n * three\n * four\n */\nfunction f() {}",
      filename: "/repo/packages/core/src/x.ts",
      errors: [errorOf("tooLong")],
    },
    {
      name: "untracked TODO",
      code: "// TODO: fix later\nconst a = 1;",
      filename: app,
      errors: [errorOf("untrackedTodo")],
    },
    {
      name: "FIXME is never allowed",
      code: "// FIXME(#12) broken\nconst a = 1;",
      filename: app,
      errors: [errorOf("untrackedTodo")],
    },
  ],
});
