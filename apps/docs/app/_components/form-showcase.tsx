"use client";

import { Checkbox } from "@eira/ui/components/checkbox";
import { Form, FormField, FormSubmit, useForm } from "@eira/ui/components/form";
import { Input } from "@eira/ui/components/input";
import { Label } from "@eira/ui/components/label";
import { TagInput } from "@eira/ui/components/tag-input";
import { Textarea } from "@eira/ui/components/textarea";
import { toast } from "@eira/ui/components/toast";
import { z } from "zod";
import { Demo } from "~/app/_components/demo";

const schema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters"),
  email: z.email("Enter a valid email address"),
  topics: z.array(z.string()).min(1, "Pick at least one topic").max(4, "4 topics at most"),
  message: z.string().max(280, "Keep it under 280 characters"),
  terms: z.literal(true, "Accept the terms to continue"),
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function FormShowcase() {
  const form = useForm({
    schema,
    defaultValues: {
      name: "",
      email: "",
      topics: [] as string[],
      message: "",
      terms: false as boolean,
    },
    onSubmit: async (values) => {
      await wait(1200);
      // Pretend the server already knows this address.
      if (values.email.endsWith("@taken.dev")) {
        return { errors: { email: "That address is already registered" } };
      }
      toast.success(`Thanks, ${values.name}! You're on the list.`);
      form.reset();
    },
  });

  return (
    <Demo
      title="Join the beta"
      description="Validated with a Zod schema. A field is checked when you leave it, then as you type, so errors clear the moment they're fixed. Submitting checks everything and focuses the first problem. Try an address ending in @taken.dev to see an error from the server."
      className="block"
      wide
    >
      <Form form={form} className="max-w-md">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            form={form}
            name="name"
            label="Name"
            required
            render={(field) => <Input autoComplete="name" {...field} />}
          />
          <FormField
            form={form}
            name="email"
            label="Email"
            required
            render={(field) => <Input type="email" autoComplete="email" {...field} />}
          />
        </div>
        <FormField
          form={form}
          name="topics"
          label="Interested in"
          description="Press Enter after each one."
          required
          render={({ value, onChange, onBlur, name }) => (
            <TagInput
              name={name}
              value={value}
              onValueChange={onChange}
              onBlur={onBlur}
              placeholder="Forms, motion…"
            />
          )}
        />
        <FormField
          form={form}
          name="message"
          label="Anything else?"
          render={(field) => <Textarea autoResize rows={2} {...field} />}
        />
        <FormField
          form={form}
          name="terms"
          render={({ value, onChange, onBlur }) => (
            <div className="flex items-center gap-2">
              <Checkbox
                className="peer"
                checked={value}
                onCheckedChange={(checked) => onChange(checked === true)}
                onBlur={onBlur}
              />
              <Label>I accept the terms</Label>
            </div>
          )}
        />
        <div className="flex gap-2">
          <FormSubmit form={form} loadingLabel="Joining">
            Join the beta
          </FormSubmit>
        </div>
      </Form>
    </Demo>
  );
}
