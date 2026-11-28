import { RuleTester } from "oxlint/plugins-dev";

import { noRawEnvAndConsoleRule } from "../../dune/rules/no-raw-env-and-console.ts";

const tester = new RuleTester({ languageOptions: { parserOptions: { lang: "ts" } } });
const env = { messageId: "rawEnv" };
const consoleError = { messageId: "rawConsole" };
const app = "/repo/apps/api/src/routes/greetings.ts";

tester.run("dune/no-raw-env-and-console", noRawEnvAndConsoleRule, {
  valid: [
    { code: "const port = env.port;", filename: app },
    { code: "const modules = import.meta.glob('./*.tsx');", filename: app },
    { code: "logger.info('ready');", filename: app },
    { code: "const console = { log() {} }; console.log('x');", filename: app },
    { code: "const p = { env: 1 }; p.env;", filename: app },
    { code: "const port = process.env.PORT;", filename: "/repo/apps/api/src/env.ts" },
    { code: "const dev = import.meta.env.DEV;", filename: "C:\\repo\\apps\\web\\src\\env.ts" },
    { code: "console.info('x');", filename: "/repo/packages/core/src/logger/logger.ts" },
  ],
  invalid: [
    { code: "const port = process.env.PORT;", filename: app, errors: [env] },
    { code: "const dev = import.meta.env.DEV;", filename: app, errors: [env] },
    {
      name: "env.ts outside src is not the env module",
      code: "const port = process.env.PORT;",
      filename: "/repo/apps/api/env.ts",
      errors: [env],
    },
    { code: "console.log('debug');", filename: app, errors: [consoleError] },
    {
      name: "console in core outside logger",
      code: "console.error('x');",
      filename: "/repo/packages/core/src/http/request.ts",
      errors: [consoleError],
    },
    {
      name: "console in env module is still banned",
      code: "console.warn('x');",
      filename: "/repo/apps/web/src/env.ts",
      errors: [consoleError],
    },
  ],
});
