import { z } from "zod";

/** Required text such as a title or name. Trimmed, so spaces alone do not count. */
export function shortText(label: string, max = 120) {
  const required = `${label} is required.`;
  return z
    .string(required)
    .trim()
    .min(1, required)
    .max(max, `${label} must be ${max} characters or fewer.`);
}

/** Text that may be empty or span lines, such as a note. Trimmed. */
export function longText(label: string, max = 2000) {
  return z
    .string(`${label} must be text.`)
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`);
}

/** A number typed into a form or sent as JSON. Blank is an error, where `z.coerce` would read 0. */
export function formNumber(label: string) {
  const error = `${label} must be a number.`;
  const typed = z
    .string()
    .trim()
    .regex(/^-?(?:\d+\.?\d*|\.\d+)$/u, error);
  return z.union([typed, z.number()], error).transform(Number).pipe(z.number(error));
}

/** A field that may be left blank, such as `optionalField(formNumber("Age"))`. Blank is `undefined`. */
export function optionalField<S extends z.ZodType>(schema: S) {
  return z.preprocess(
    (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
    schema.optional(),
  );
}

/** An address that is safe to put in a link; rejects `javascript:` and other schemes. */
export const webUrl = z.url({
  protocol: /^https?$/u,
  error: "Enter a full web address, starting with https://.",
});
