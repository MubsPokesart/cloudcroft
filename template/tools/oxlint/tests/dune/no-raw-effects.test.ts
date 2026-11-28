import { RuleTester } from "oxlint/plugins-dev";

import { noRawEffectsRule } from "../../dune/rules/no-raw-effects.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "tsx" } } });
const error = { messageId: "rawEffect" };
const app = "/repo/apps/web/src/features/x/view.tsx";

tester.run("dune/no-raw-effects", noRawEffectsRule, {
  valid: [
    { code: "import { useMountEffect } from '@croft/core';", filename: app },
    { code: "import { useState } from 'react'; const [a] = useState(0);", filename: app },
    { code: "const x = { useEffect() {} }; x.useEffect();", filename: app },
    {
      name: "allowed inside core/react wrappers",
      code: "import { useEffect } from 'react'; useEffect(() => {}, []);",
      filename: "/repo/packages/core/src/react/effects.ts",
    },
    {
      name: "allowed inside packages/ui",
      code: "import * as React from 'react'; React.useLayoutEffect(() => {});",
      filename: "C:\\repo\\packages\\ui\\src\\toast.tsx",
    },
  ],
  invalid: [
    {
      name: "named import",
      code: "import { useEffect } from 'react';",
      filename: app,
      errors: [error],
    },
    {
      name: "aliased import",
      code: "import { useLayoutEffect as ule } from 'react';",
      filename: app,
      errors: [error],
    },
    {
      name: "namespace call",
      code: "import * as React from 'react'; React.useEffect(() => {}, []);",
      filename: app,
      errors: [error],
    },
    {
      name: "windows path outside allowed dirs",
      code: "import { useEffect } from 'react';",
      filename: "C:\\repo\\apps\\web\\src\\routes\\root.tsx",
      errors: [error],
    },
  ],
});
