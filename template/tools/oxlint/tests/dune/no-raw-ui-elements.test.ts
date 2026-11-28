import { RuleTester } from "oxlint/plugins-dev";

import { noRawUiElementsRule } from "../../dune/rules/no-raw-ui-elements.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const page = "/repo/apps/web/src/routes/index.tsx";

tester.run("dune/no-raw-ui-elements", noRawUiElementsRule, {
  valid: [
    { code: "const v = <Button onClick={go}>Go</Button>;", filename: page },
    { code: "const v = <table><output>1</output></table>;", filename: page },
    { code: "const v = <ui.button />;", filename: page },
    { code: "const v = <button type='button' />;", filename: "/repo/packages/ui/src/button.tsx" },
  ],
  invalid: [
    { code: "const v = <button type='button'>Go</button>;", filename: page, errors: 1 },
    { code: "const v = <input />;", filename: page, errors: 1 },
    { code: "const v = <select></select>;", filename: page, errors: 1 },
    { code: "const v = <textarea />;", filename: page, errors: 1 },
    {
      name: "anchor names Link replacement",
      code: "const v = <a href='/x'>x</a>;",
      filename: "/repo/apps/web/src/dev/showcase/page.tsx",
      errors: [
        {
          message:
            "Raw `<a>` is banned outside packages/ui (AGENTS.md: dune/no-raw-ui-elements). Use `Link` from `@croft/ui` so focus, motion and tokens stay consistent.",
        },
      ],
    },
  ],
});
