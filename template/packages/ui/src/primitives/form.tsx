import { Form as BaseForm } from "@base-ui/react/form";
import { useExternalSyncEffect } from "@croft/core/react";
import { parseBoundary } from "@croft/core/schema";
import { useContext, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import type { $ZodType, output } from "zod/v4/core";
import { cn } from "../lib/cn.ts";
import { FormPending, HoldDialogOpen } from "../lib/pending.ts";
import { useAttempt } from "../lib/use-attempt.ts";
import { Button, type ButtonProps } from "./button.tsx";
import { fieldErrorClassName } from "./field.tsx";

/**
 * What a server turned down, by field name: `{ errors: { email: "This email is taken." } }`. A name
 * that is not a field shows its message under the form.
 */
export interface Refusal {
  readonly errors: Readonly<Record<string, string>>;
}

export interface FormProps<S extends $ZodType> {
  /** Usually the same schema the API checks. Its messages appear next to the matching fields. */
  readonly schema: S;
  /**
   * Receives checked values. Return the save promise so the form can wait for it and report failure.
   * Resolve to a `Refusal` to show the server's own messages on the fields.
   */
  readonly onSubmit: (values: output<S>) => void | Promise<void | Refusal>;
  /** `Field`, `Checkbox` and `Switch` with names from the schema, plus a `SubmitButton`. */
  readonly children: ReactNode;
  readonly className?: string;
}

/**
 * A form checked by a flat object schema. An invalid submit shows each message on its field and
 * moves focus to the first one. A valid submit runs once at a time, with the fields read-only until
 * it ends. Inputs give text, so check a number with `formNumber` from `@croft/contracts`. Fields
 * that are `disabled` are left out of the values; use `readOnly` for one that is only shown.
 */
export function Form<S extends $ZodType>({ schema, onSubmit, children, className }: FormProps<S>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const { status, run, reset } = useAttempt();
  const holdDialogOpen = useContext(HoldDialogOpen);
  useExternalSyncEffect(status === "pending" ? holdDialogOpen : null, (hold) => hold?.());

  const submit = (values: BaseForm.Values): void => {
    if (status === "pending") return;
    const show = (messages: readonly (readonly [name: string, message: string])[]): void => {
      const isField = ([name]: readonly [name: string, message: string]) =>
        Object.hasOwn(values, name);
      // Reversed, so the first message for a field wins.
      setErrors(Object.fromEntries(messages.filter(isField).toReversed()));
      setFormError(messages.find((message) => !isField(message))?.[1] ?? null);
    };
    const parsed = parseBoundary("form", schema, values);
    if (!parsed.ok) {
      reset();
      show(parsed.error.issues.map(({ path, message }) => [path, message]));
      return;
    }
    setFormError(null);
    void run(async () => {
      const refusal = await onSubmit(parsed.value);
      if (refusal) show(Object.entries(refusal.errors));
    });
  };

  return (
    <FormPending value={status === "pending"}>
      {/* React passes a submit in a dialog or popover on to the form that renders it. Base UI skips
          its own `onSubmit` when the browser refuses a value, so this stops it from outside. */}
      <div className="contents" onSubmit={(event) => event.stopPropagation()}>
        <BaseForm
          data-slot="form"
          errors={errors}
          // Base UI refuses to submit while an old error shows, even when another field fixed it.
          onSubmitCapture={(event) => {
            if (event.target === event.currentTarget) flushSync(() => setErrors({}));
          }}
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
      </div>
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
