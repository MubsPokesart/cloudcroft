import { safeParse, type $ZodError, type $ZodType, type output } from "zod/v4/core";

export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export function ok<T>(value: T): Result<T, never> {
  return { ok: true, value };
}

export function err<E>(error: E): Result<never, E> {
  return { ok: false, error };
}

export interface BoundaryIssue {
  readonly path: string;
  readonly message: string;
}

export class BoundaryError extends Error {
  override readonly name = "BoundaryError";
  readonly boundary: string;
  readonly issues: readonly BoundaryIssue[];

  constructor(boundary: string, issues: readonly BoundaryIssue[]) {
    super(
      `Invalid ${boundary}: ${issues.map((issue) => `${issue.path} ${issue.message}`).join("; ")}`,
    );
    this.boundary = boundary;
    this.issues = issues;
  }
}

function toIssues(error: $ZodError): readonly BoundaryIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.length === 0 ? "(root)" : issue.path.map(String).join("."),
    message: issue.message,
  }));
}

/**
 * Validates untrusted `input` at a named boundary (HTTP body, env, storage) without throwing.
 */
export function parseBoundary<S extends $ZodType>(
  boundary: string,
  schema: S,
  input: unknown,
): Result<output<S>, BoundaryError> {
  const parsed = safeParse(schema, input);
  return parsed.success
    ? ok(parsed.data)
    : err(new BoundaryError(boundary, toIssues(parsed.error)));
}

/**
 * Validates untrusted `input` and throws a `BoundaryError` naming every failing path.
 */
export function assertBoundary<S extends $ZodType>(
  boundary: string,
  schema: S,
  input: unknown,
): output<S> {
  const result = parseBoundary(boundary, schema, input);
  if (!result.ok) {
    throw result.error;
  }
  return result.value;
}

/**
 * The approved replacement for `JSON.parse`: parses `text` and validates it against `schema`.
 */
export function parseJson<S extends $ZodType>(
  boundary: string,
  schema: S,
  text: string,
): Result<output<S>, BoundaryError> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Malformed JSON";
    return err(new BoundaryError(boundary, [{ path: "(root)", message }]));
  }
  return parseBoundary(boundary, schema, raw);
}

/**
 * Compile-time exhaustiveness check for discriminated unions in `switch` defaults.
 */
export function exhaustive(value: never): never {
  throw new Error(`Unhandled variant: ${JSON.stringify(value)}`);
}
