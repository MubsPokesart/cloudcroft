import { z } from "zod/mini";

function atMost(label: string, max: number) {
  return z.maxLength(max, `${label} must be ${max} characters or fewer.`);
}

/** Required text such as a title or name. Trimmed, so spaces alone do not count. */
export function shortText(label: string, max = 120) {
  return z
    .string(`${label} is required.`)
    .check(z.trim(), z.minLength(1, `${label} is required.`), atMost(label, max));
}

/** Text that may be empty or span lines, such as a note. Trimmed. */
export function longText(label: string, max = 2000) {
  return z.string(`${label} must be text.`).check(z.trim(), atMost(label, max));
}

/**
 * A number typed into a form or sent as JSON. Empty text is an error, where `z.coerce.number()`
 * would read 0. Add limits with `.check(z.minimum(1, "…"))`.
 */
export function formNumber(label: string) {
  const error = `${label} must be a number.`;
  const typed = z.string().check(z.trim(), z.regex(/^-?(?:\d+\.?\d*|\.\d+)$/u, error));
  return z.pipe(z.pipe(z.union([typed, z.number()], error), z.transform(Number)), z.number(error));
}

/**
 * A field that may be left blank, such as `optionalField(formNumber("Age"))`: a blank answer
 * becomes `undefined`. An input submits it as `""`, which `z.optional` alone would check.
 */
export function optionalField<S extends z.ZodMiniType>(schema: S) {
  const blankIsMissing = z.transform<z.input<S> | "" | undefined, unknown>((value) =>
    typeof value === "string" && value.trim() === "" ? undefined : value,
  );
  return z.optional(z.pipe(blankIsMissing, z.optional(schema)));
}

/** An address that is safe to put in a link; rejects `javascript:` and other schemes. */
export const webUrl = z.url({
  protocol: /^https?$/u,
  error: "Enter a full web address, starting with https://.",
});
