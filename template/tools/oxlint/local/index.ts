import { definePlugin } from "@oxlint/plugins";

import { noHardcodedApiPathsRule } from "./rules/no-hardcoded-api-paths.ts";

/** App-specific rules graduated from repeated agent mistakes via `/garden`. */
const localPlugin = definePlugin({
  meta: { name: "local" },
  rules: {
    "no-hardcoded-api-paths": noHardcodedApiPathsRule,
  },
});

export default localPlugin;
