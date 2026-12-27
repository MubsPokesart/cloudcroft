import { z } from "zod";

/**
 * Checks data from outside this code (another site, the database, the environment) and throws a
 * readable error naming `what` was wrong. For data that may be bad, use `schema.safeParse`.
 */
export function check<S extends z.ZodType>(what: string, schema: S, input: unknown): z.output<S> {
  const result = schema.safeParse(input);
  if (!result.success) throw new Error(`Unexpected ${what}:\n${z.prettifyError(result.error)}`);
  return result.data;
}
