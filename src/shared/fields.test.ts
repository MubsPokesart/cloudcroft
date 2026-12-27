import { describe, expect, it } from "vitest";
import { z } from "zod";

import { formNumber, longText, optionalField, shortText, webUrl } from "./fields.ts";

function messages(schema: z.ZodType, input: unknown): string[] {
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

describe("formNumber", () => {
  const price = formNumber("Price").refine((price) => price >= 0, "Price cannot be negative.");

  it.each([
    [" 4.50 ", 4.5],
    ["0", 0],
    [".5", 0.5],
    [12, 12],
  ])("reads %j", (input, expected) => {
    expect(price.parse(input)).toBe(expected);
  });

  it.each([
    ["", "Price must be a number."],
    [" ", "Price must be a number."],
    ["ten", "Price must be a number."],
    ["0x10", "Price must be a number."],
    [null, "Price must be a number."],
    ["-1", "Price cannot be negative."],
  ])("explains %j in words a form can show", (input, message) => {
    expect(messages(price, input)).toEqual([message]);
  });
});

describe("optionalField", () => {
  const profile = z.object({
    age: optionalField(formNumber("Age")),
    site: optionalField(webUrl),
  });

  it("lets a field be blank or missing, and still checks an answer", () => {
    expect(profile.parse({ age: "", site: "  " })).toStrictEqual({
      age: undefined,
      site: undefined,
    });
    expect(profile.parse({})).toEqual({});
    expect(profile.parse({ age: "41", site: "https://a.test/" })).toEqual({
      age: 41,
      site: "https://a.test/",
    });
    expect(messages(profile, { age: "old", site: "" })).toEqual(["Age must be a number."]);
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
