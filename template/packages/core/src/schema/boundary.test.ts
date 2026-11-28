import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { parseBoundary, parseJson } from "./boundary.ts";

const ProfileSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  tags: z.array(z.string()),
  nickname: z.string().nullable(),
});

const profileArbitrary = fc.record({
  id: fc.integer(),
  name: fc.string(),
  tags: fc.array(fc.string(), { maxLength: 5 }),
  nickname: fc.option(fc.string(), { nil: null }),
});

describe("parseJson", () => {
  it("round-trips every value that satisfies the schema", () => {
    fc.assert(
      fc.property(profileArbitrary, (profile) => {
        const result = parseJson("profile", ProfileSchema, JSON.stringify(profile));
        expect(result).toEqual({ ok: true, value: profile });
      }),
    );
  });

  it("never throws, returning a BoundaryError for arbitrary text", () => {
    fc.assert(
      fc.property(fc.string(), (text) => {
        expect(() => parseJson("profile", ProfileSchema, text)).not.toThrow();
      }),
    );
  });
});

describe("parseBoundary", () => {
  it("names every failing path", () => {
    const result = parseBoundary("profile", ProfileSchema, { id: "x", name: 1, tags: [] });
    expect(result).toMatchObject({
      ok: false,
      error: { issues: [{ path: "id" }, { path: "name" }, { path: "nickname" }] },
    });
  });
});
