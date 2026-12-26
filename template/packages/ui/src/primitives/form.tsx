import { Form as BaseForm } from "@base-ui/react/form";
import { parseBoundary } from "@croft/core/schema";
import { createContext, useContext, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { $ZodType, output } from "zod/v4/core";
import { cn } from "../lib/cn.ts";
import { useAttempt } from "../lib/use-attempt.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { fieldErrorClassName } from "./field.tsx";

const FormPending = createContext(false);

export interface FormProps<S extends $ZodType> {
  /** Usually the same schema the API checks. Its messages appear next to the matching fields. */
  readonly schema: S;
  /** Receives checked values. Return the save promise so the form can wait for it and report failure. */
  readonly onSubmit: (values: output<S>) => void | Promise<void>;
  /** `Field`, `Checkbox` and `Switch` with names from the schema, plus a `SubmitButton`. */
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * A form checked by a flat object schema. An invalid submit shows each message on its field and
 * moves focus to the first one; a valid submit can only run once at a time.
 */
export function Form<S extends $ZodType>({ schema, onSubmit, children, className }: FormProps<S>) {
  const [errors, setErrors] = useState(new Map<string, string>());
  const [formError, setFormError] = useState<string | null>(null);
  const { status, run, reset } = useAttempt();

  const submit = (values: BaseForm.Values): void => {
    const parsed = parseBoundary("form", schema, values);
    if (parsed.ok) {
      setFormError(null);
      void run(() => onSubmit(parsed.value));
      return;
    }
    reset();
    const { issues } = parsed.error;
    setErrors(new Map(issues.map(({ path, message }) => [path, message] as const).toReversed()));
    setFormError(issues.find(({ path }) => !Object.hasOwn(values, path))?.message ?? null);
  };

  return (
    <FormPending value={status === "pending"}>
      <BaseForm
        data-slot="form"
        errors={Object.fromEntries(errors)}
        // Base UI refuses to submit while an old error shows, even when another field fixed it.
        onSubmitCapture={() => flushSync(() => setErrors(new Map()))}
        onFormSubmit={submit}
        className={cn("flex flex-col gap-4", className)}
      >
        {children}
        {formError === null && status !== "failed" ? null : (
          <p role="alert" className={cn(fieldErrorClassName, "w-full")}>
            {formError ?? "That did not go through. Try again."}
          </p>
        )}
      </BaseForm>
    </FormPending>
  );
}

/** Submits the surrounding `Form`; disabled while a submit is running. */
export function SubmitButton({ disabled = false, ...props }: ButtonProps) {
  const pending = useContext(FormPending);
  return (
    <Button
      type="submit"
      disabled={disabled || pending}
      focusableWhenDisabled={pending}
      {...props}
    />
  );
}
