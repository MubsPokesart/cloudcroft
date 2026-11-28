import { definePlugin } from "@oxlint/plugins";

import { noAsCastsRule } from "./rules/no-as-casts.ts";
import { noLowValueCommentsRule } from "./rules/no-low-value-comments.ts";
import { noRawEffectsRule } from "./rules/no-raw-effects.ts";
import { noRawEnvAndConsoleRule } from "./rules/no-raw-env-and-console.ts";
import { noRawFetchRule } from "./rules/no-raw-fetch.ts";
import { noRawTimersRule } from "./rules/no-raw-timers.ts";
import { noRawUiElementsRule } from "./rules/no-raw-ui-elements.ts";
import { noUnvalidatedJsonParseRule } from "./rules/no-unvalidated-json-parse.ts";
import { strictSuppressionFormatRule } from "./rules/strict-suppression-format.ts";

/** Core 5 wrapper bans, cast/comment hygiene and Gap #6 suppression governance. */
const dunePlugin = definePlugin({
  meta: { name: "dune" },
  rules: {
    "no-raw-effects": noRawEffectsRule,
    "no-raw-fetch": noRawFetchRule,
    "no-raw-ui-elements": noRawUiElementsRule,
    "no-raw-timers": noRawTimersRule,
    "no-raw-env-and-console": noRawEnvAndConsoleRule,
    "no-as-casts": noAsCastsRule,
    "no-low-value-comments": noLowValueCommentsRule,
    "strict-suppression-format": strictSuppressionFormatRule,
    "no-unvalidated-json-parse": noUnvalidatedJsonParseRule,
  },
});

export default dunePlugin;
