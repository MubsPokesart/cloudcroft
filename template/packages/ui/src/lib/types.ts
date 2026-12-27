/**
 * Without the browser's own checks: they run first and would hide the messages of the `Form` schema.
 * The name comes from `Field`.
 */
export type SchemaChecked<P> = Omit<
  P,
  "name" | "required" | "pattern" | "min" | "max" | "step" | "minLength" | "maxLength"
>;

export type StringClassName<P> = Omit<P, "className"> & { readonly className?: string | undefined };
