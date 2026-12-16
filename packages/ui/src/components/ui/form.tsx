"use client";

import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/**
 * A form whose fields are checked against a schema: Zod, Valibot, ArkType or any library
 * that implements Standard Schema (https://standardschema.dev). Eira needs no form library.
 *
 *   const schema = z.object({ email: z.email("Enter a valid email") });
 *   const form = useForm({ schema, defaultValues: { email: "" }, onSubmit: save });
 *
 *   <Form form={form}>
 *     <FormField form={form} name="email" label="Email"
 *       render={(field) => <Input type="email" {...field} />} />
 *     <FormSubmit form={form}>Save</FormSubmit>
 *   </Form>
 *
 * Fields aren't judged while you're still typing into them for the first time: a field is
 * checked once you leave it, and from then on as you type, so its error clears the moment
 * it's fixed. Submitting checks everything; invalid fields shake, their errors slide open and
 * the first one takes focus. While `onSubmit` runs, the submit button shows a spinner. To
 * show errors from the server, return them from `onSubmit` as `{ errors: { email: "…" } }`.
 */

// The parts of Standard Schema v1 used here, so no package is needed for the types.
type StandardIssue = {
  readonly message: string;
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
};
type StandardResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardIssue> };
type StandardSchema<Input = unknown, Output = Input> = {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => StandardResult<Output> | Promise<StandardResult<Output>>;
    readonly types?: { readonly input: Input; readonly output: Output } | undefined;
  };
};

type Values = Record<string, unknown>;
type Errors<T> = Partial<Record<keyof T & string, string>>;

type UseFormOptions<T extends Values, Output> = {
  schema: StandardSchema<T, Output>;
  defaultValues: T;
  /**
   * Runs with the parsed values once everything is valid. Return (or resolve to)
   * `{ errors: { field: "message" } }` to show errors from the server.
   */
  onSubmit: (values: Output) => unknown;
};

type FormApi<T extends Values> = {
  values: T;
  errors: Errors<T>;
  /** Whether onSubmit is running. */
  submitting: boolean;
  /** How many times the form has been submitted. */
  submitCount: number;
  setValue: <K extends keyof T & string>(name: K, value: T[K]) => void;
  setError: (name: keyof T & string, message: string | undefined) => void;
  /** Marks a field as left, so it's checked from now on. */
  touch: (name: keyof T & string) => void;
  reset: (values?: T) => void;
  handleSubmit: (event?: React.FormEvent) => Promise<void>;
  formRef: React.RefObject<HTMLFormElement | null>;
};

/** "address.city" from a Standard Schema issue path. */
function pathOf(issue: StandardIssue) {
  return (issue.path ?? [])
    .map((part) => String(typeof part === "object" ? part.key : part))
    .join(".");
}

function useForm<T extends Values, Output = T>({
  schema,
  defaultValues,
  onSubmit,
}: UseFormOptions<T, Output>): FormApi<T> {
  const [values, setValues] = React.useState(defaultValues);
  const [errors, setErrors] = React.useState<Errors<T>>({});
  const [touched, setTouched] = React.useState<Partial<Record<keyof T, true>>>({});
  const [submitting, setSubmitting] = React.useState(false);
  const [submitCount, setSubmitCount] = React.useState(0);
  const formRef = React.useRef<HTMLFormElement>(null);
  // Bumped to focus the first invalid control, once React has rendered the errors.
  const [focusRequest, setFocusRequest] = React.useState(0);
  React.useEffect(() => {
    if (focusRequest === 0) return;
    formRef.current?.querySelector<HTMLElement>("[aria-invalid=true]")?.focus();
  }, [focusRequest]);
  // Only the latest check may write its errors, in case an async schema answers late.
  const run = React.useRef(0);

  const check = async (next: T) => {
    const id = ++run.current;
    const result = await schema["~standard"].validate(next);
    const found: Errors<T> = {};
    for (const issue of result.issues ?? []) {
      const key = pathOf(issue).split(".")[0] as keyof T & string;
      found[key] ??= issue.message;
    }
    return { id, found, result };
  };

  /** Re-checks and shows errors only for the fields the user has finished with. */
  const recheck = async (next: T, visible: Partial<Record<keyof T, true>>, all: boolean) => {
    const { id, found } = await check(next);
    if (id !== run.current) return;
    setErrors((current) => {
      const merged: Errors<T> = {};
      for (const key of Object.keys(next) as (keyof T & string)[]) {
        if (all || visible[key]) merged[key] = found[key];
        // Keep server errors on fields nobody has touched since.
        else if (current[key] && !found[key]) merged[key] = current[key];
      }
      return merged;
    });
  };

  const api: FormApi<T> = {
    values,
    errors,
    submitting,
    submitCount,
    formRef,
    setValue: (name, value) => {
      const next = { ...values, [name]: value };
      setValues(next);
      if (touched[name] || submitCount > 0) void recheck(next, touched, submitCount > 0);
    },
    setError: (name, message) => setErrors((current) => ({ ...current, [name]: message })),
    touch: (name) => {
      if (touched[name]) return;
      const next = { ...touched, [name]: true as const };
      setTouched(next);
      void recheck(values, next, submitCount > 0);
    },
    reset: (next = defaultValues) => {
      setValues(next);
      setErrors({});
      setTouched({});
      setSubmitCount(0);
    },
    handleSubmit: async (event) => {
      event?.preventDefault();
      if (submitting) return;
      setSubmitCount((n) => n + 1);
      const { id, found, result } = await check(values);
      if (id !== run.current) return;
      setErrors(found);
      if (result.issues) {
        setFocusRequest((n) => n + 1);
        return;
      }
      setSubmitting(true);
      try {
        const outcome = await onSubmit(result.value);
        if (outcome && typeof outcome === "object" && "errors" in outcome && outcome.errors) {
          setErrors(outcome.errors as Errors<T>);
          setFocusRequest((n) => n + 1);
        }
      } finally {
        setSubmitting(false);
      }
    },
  };
  return api;
}

type FormProps<T extends Values> = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  form: FormApi<T>;
};

function Form<T extends Values>({ form, className, ...props }: FormProps<T>) {
  return (
    <form
      ref={form.formRef}
      data-slot="form"
      noValidate
      aria-busy={form.submitting || undefined}
      onSubmit={form.handleSubmit}
      className={cn("grid gap-5", className)}
      {...props}
    />
  );
}

/** What FormField hands to its control. Spread it onto Input, Textarea and the like. */
type FormControlProps<V> = {
  name: string;
  value: V;
  onChange: (eventOrValue: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | V) => void;
  onBlur: () => void;
};

type FormFieldProps<T extends Values, K extends keyof T & string> = {
  form: FormApi<T>;
  name: K;
  label?: React.ReactNode;
  description?: React.ReactNode;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  /**
   * Renders the control. For text fields spread the props; for others pass the value and
   * onChange to the right props, e.g. `<Switch checked={field.value} onCheckedChange={field.onChange} />`.
   */
  render: (field: FormControlProps<T[K]>) => React.ReactNode;
};

function FormField<T extends Values, K extends keyof T & string>({
  form,
  name,
  label,
  description,
  required,
  disabled,
  className,
  render,
}: FormFieldProps<T, K>) {
  const error = form.errors[name];
  const field: FormControlProps<T[K]> = {
    name,
    value: form.values[name],
    onChange: (eventOrValue) => {
      const value =
        eventOrValue && typeof eventOrValue === "object" && "target" in eventOrValue
          ? (eventOrValue.target as HTMLInputElement).type === "checkbox"
            ? (eventOrValue.target as HTMLInputElement).checked
            : eventOrValue.target.value
          : eventOrValue;
      form.setValue(name, value as T[K]);
    },
    onBlur: () => form.touch(name),
  };
  return (
    <Field
      invalid={!!error}
      required={required}
      disabled={disabled || form.submitting}
      className={className}
    >
      {label != null && <FieldLabel>{label}</FieldLabel>}
      {render(field)}
      {description != null && <FieldDescription>{description}</FieldDescription>}
      <FieldError>{error}</FieldError>
    </Field>
  );
}

/** The submit button. It shows a spinner while onSubmit runs. */
function FormSubmit<T extends Values>({
  form,
  loadingLabel = "Submitting",
  ...props
}: Omit<ButtonProps, "type" | "form"> & { form: FormApi<T> }) {
  return (
    <Button
      data-slot="form-submit"
      type="submit"
      loading={form.submitting}
      loadingLabel={loadingLabel}
      {...props}
    />
  );
}

export {
  Form,
  type FormApi,
  type FormControlProps,
  FormField,
  type FormFieldProps,
  type FormProps,
  FormSubmit,
  type StandardSchema,
  type UseFormOptions,
  useForm,
};
