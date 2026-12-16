"use client";

import { Button } from "@eira/ui/components/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@eira/ui/components/field";
import { Input } from "@eira/ui/components/input";
import { spring } from "@eira/ui/lib/motion";
import { Check, Eye, EyeOff, Mail, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function SubscribeDemo() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");

  const error = !email
    ? "Enter your email address."
    : !EMAIL.test(email)
      ? "That email doesn't look right."
      : "";
  const showError = submitted && !!error;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitted(true);
    if (error) return;
    setStatus("sending");
    setTimeout(() => setStatus("done"), 1200);
  }

  return (
    <form onSubmit={submit} noValidate className="grid w-full max-w-md gap-3">
      <Field invalid={showError} required>
        <FieldLabel>Email</FieldLabel>
        <div className="flex gap-2">
          <Input
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setStatus("idle");
            }}
            startIcon={<Mail />}
          />
          <Button type="submit" loading={status === "sending"} className="min-w-28">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={status === "done" ? "done" : "idle"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={spring.smooth}
                className="inline-flex items-center gap-1.5"
              >
                {status === "done" ? (
                  <>
                    <Check /> Subscribed
                  </>
                ) : (
                  "Subscribe"
                )}
              </motion.span>
            </AnimatePresence>
          </Button>
        </div>
        <FieldDescription>One email a month. Unsubscribe any time.</FieldDescription>
        <FieldError>{error}</FieldError>
      </Field>
    </form>
  );
}

function SearchDemo() {
  const [query, setQuery] = useState("");
  return (
    <Input
      aria-label="Search components"
      placeholder="Search components…"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
      startIcon={<Search />}
      endIcon={
        <AnimatePresence>
          {query && (
            <motion.button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={spring.snappy}
              className="grid size-6 cursor-pointer place-items-center rounded-full text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <X className="size-3.5!" />
            </motion.button>
          )}
        </AnimatePresence>
      }
      wrapperClassName="max-w-sm"
    />
  );
}

function PasswordDemo() {
  const [visible, setVisible] = useState(false);
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Password</FieldLabel>
      <Input
        type={visible ? "text" : "password"}
        autoComplete="new-password"
        defaultValue="correct horse battery"
        endIcon={
          <button
            type="button"
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
            className="grid size-7 cursor-pointer place-items-center overflow-hidden rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          >
            <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
              <AnimatePresence initial={false}>
                <motion.span
                  key={visible ? "hide" : "show"}
                  initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
                  transition={spring.snappy}
                  className="grid place-items-center"
                >
                  {visible ? <EyeOff /> : <Eye />}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        }
      />
      <FieldDescription>At least 12 characters.</FieldDescription>
    </Field>
  );
}

export function InputShowcase() {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        wide
        title="Validation"
        description="Submit with a bad address: the field shakes once and the error slides in. It clears as soon as the value is fixed. Errors are linked to the input and announced by screen readers."
      >
        <SubscribeDemo />
      </Demo>

      <Demo
        title="Field"
        description="Field links the label, description and error to the input, so ids and ARIA attributes are handled for you."
        className="grid max-w-sm gap-5"
      >
        <Field required>
          <FieldLabel>Full name</FieldLabel>
          <Input placeholder="Ada Lovelace" autoComplete="name" />
          <FieldDescription>As it appears on your invoices.</FieldDescription>
        </Field>
      </Demo>

      <Demo
        title="Sizes"
        description="Matches the button heights, so they line up in a row."
        className="grid max-w-sm gap-3"
      >
        <div className="flex gap-2">
          <Input size="sm" aria-label="Small input" placeholder="Small" />
          <Button size="sm">Go</Button>
        </div>
        <div className="flex gap-2">
          <Input size="md" aria-label="Medium input" placeholder="Medium" />
          <Button size="md">Go</Button>
        </div>
        <div className="flex gap-2">
          <Input size="lg" aria-label="Large input" placeholder="Large" />
          <Button size="lg">Go</Button>
        </div>
      </Demo>

      <Demo
        title="Icons and actions"
        description="A decorative start icon, and an end slot that can hold small buttons, like clear or show password."
        className="grid gap-5"
      >
        <SearchDemo />
        <PasswordDemo />
      </Demo>

      <Demo title="States" description="Disabled and read-only." className="grid max-w-sm gap-5">
        <Field disabled>
          <FieldLabel>Workspace</FieldLabel>
          <Input defaultValue="eira-ui" />
        </Field>
        <Field>
          <FieldLabel>API endpoint</FieldLabel>
          <Input readOnly defaultValue="https://api.example.com/v1" />
          <FieldDescription>Read-only: you can select and copy it.</FieldDescription>
        </Field>
      </Demo>
    </div>
  );
}
