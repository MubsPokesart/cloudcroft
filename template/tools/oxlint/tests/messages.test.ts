import path from "node:path";

import { describe, expect, it } from "vitest";

import { readRepoFacts } from "../../verify/agent-docs-facts.ts";
import dunePlugin from "../dune/index.ts";
import localPlugin from "../local/index.ts";

const facts = readRepoFacts(path.resolve(import.meta.dirname, "../../.."));

const imports = [dunePlugin, localPlugin].flatMap((plugin) =>
  Object.entries(plugin.rules).flatMap(([rule, { meta }]) =>
    Object.values(meta?.messages ?? {}).flatMap((message) =>
      Array.from(message.matchAll(/`(@croft\/[\w-]+)((?:\/[\w-]+)*)`/gu), ([, name, subpath]) => ({
        rule,
        name: name ?? "",
        subpath: `.${subpath ?? ""}`,
      })),
    ),
  ),
);

describe("lint messages", () => {
  it.each(imports)("$rule names an importable path: $name $subpath", ({ name, subpath }) => {
    expect(facts.packageExports.get(name)).toContain(subpath);
  });
});
