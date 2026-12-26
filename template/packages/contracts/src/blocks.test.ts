import { describe, expect, it } from "vitest";
import { z } from "zod/mini";

import { longText, shortText, webUrl } from "./blocks.ts";

function messages(schema: z.ZodMiniType, input: unknown): string[] {
  return schema.safeParse(input).error?.issues.map((issue) => issue.message) ?? [];
}

describe("shortText", () => {
  const name = shortText("Name", 5);

  it("trims before counting", () => {
    expect(name.parse("  Ada B  ")).toBe("Ada B");
  });

  it.each([
    ["spaces only", "   ", "Name is required."],
    ["a missing value", undefined, "Name is required."],
    ["too much text", "Ada Bo", "Name must be 5 characters or fewer."],
  ])("explains %s in words a form can show", (_case, input, message) => {
    expect(messages(name, input)).toEqual([message]);
  });
});

describe("longText", () => {
  it("allows nothing, keeps inner line breaks and limits length", () => {
    const note = longText("Note", 5);
    expect(note.parse(" ")).toBe("");
    expect(note.parse("a\nb\n")).toBe("a\nb");
    expect(messages(note, "123456")).toEqual(["Note must be 5 characters or fewer."]);
  });
});

describe("webUrl", () => {
  it.each(["https://example.com/a?b=1", "http://example.com"])("accepts %s", (url) => {
    expect(webUrl.safeParse(url).success).toBe(true);
  });

  it.each(["javascript:alert(1)", "data:text/html,hi", "example.com", "//example.com"])(
    "rejects %s",
    (url) => {
      expect(webUrl.safeParse(url).success).toBe(false);
    },
  );
});
