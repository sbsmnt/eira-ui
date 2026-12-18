"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldLabel } from "@/components/ui/field";
import { TagInput } from "@/components/ui/tag-input";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Decides who can see something: invite people by email, change what they can do, and share
 * a link.
 *
 *   <ShareDialog
 *     name="Summer plan"
 *     people={people}
 *     onInvite={({ emails, role }) => invite(emails, role)}
 *     onRoleChange={setRole}
 *     onRemove={remove}
 *     access={access}
 *     onAccessChange={setAccess}
 *     link="https://lantern.example/p/summer"
 *   >
 *     <Button>Share</Button>
 *   </ShareDialog>
 *
 * Type or paste several addresses at once; ones that aren't addresses, or already have
 * access, are turned away with a reason. `onInvite` can return a promise: the addresses stay
 * until it's done, and if it fails the dialog says so. Leave out a handler and that part
 * isn't offered, so someone who can only look gets a plain list.
 *
 * `SharePanel` is what's inside, for a page or a popover.
 */

type SharePerson = {
  id: string;
  name: string;
  email?: string;
  /** An image URL. Without one, their initials. */
  avatar?: string;
  /** The value of one of `roles`. */
  role: string;
  /** Owners can't be changed or removed here. */
  owner?: boolean;
  /** Invited, but hasn't answered yet. */
  pending?: boolean;
  you?: boolean;
};

type ShareOption = {
  value: string;
  label: string;
  description?: string;
};

type ShareInvite = { emails: string[]; role: string };

const defaultRoles: ShareOption[] = [
  { value: "view", label: "Can view" },
  { value: "comment", label: "Can comment" },
  { value: "edit", label: "Can edit" },
];

const defaultAccess: ShareOption[] = [
  { value: "invited", label: "Only people invited", description: "The link won't work for others" },
  { value: "link", label: "Anyone with the link", description: "No need to sign in" },
];

const EMAIL = /^[^\s@<>()"',;:]+@[^\s@.]+(?:\.[^\s@.]+)+$/;

/* -------------------------------------------------------------------------------------------- */
/* Choosing from a few                                                                          */
/* -------------------------------------------------------------------------------------------- */

function Choice({
  label,
  options,
  value,
  onValueChange,
  onRemove,
  className,
}: {
  /** What's being chosen, for screen readers. */
  label: string;
  options: ShareOption[];
  value: string;
  onValueChange?: (value: string) => void;
  onRemove?: () => void;
  className?: string;
}) {
  const current = options.find((option) => option.value === value)?.label ?? value;
  const removed = React.useRef(false);
  const plain = "shrink-0 px-2 text-sm text-muted-foreground";
  if (!onValueChange && !onRemove) return <span className={cn(plain, className)}>{current}</span>;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`${label}: ${current}`}
          className={cn(
            plain,
            "group/choice flex h-8 cursor-pointer items-center gap-1 rounded-md whitespace-nowrap outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent data-[state=open]:text-foreground",
            className,
          )}
        >
          {current}
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5 [transition:rotate_var(--duration-slow)_var(--ease-spring)] group-data-[state=open]/choice:rotate-180"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        onCloseAutoFocus={(event) => {
          // This button is on its way out with the person, so it can't take the focus back.
          if (removed.current) event.preventDefault();
          removed.current = false;
        }}
      >
        {onValueChange && (
          <DropdownMenuRadioGroup value={value} onValueChange={onValueChange}>
            {options.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value}>
                <span className="grid">
                  {option.label}
                  {option.description && (
                    <span className="text-xs text-muted-foreground">{option.description}</span>
                  )}
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        )}
        {onValueChange && onRemove && <DropdownMenuSeparator />}
        {onRemove && (
          <DropdownMenuItem
            inset={Boolean(onValueChange)}
            variant="destructive"
            onSelect={() => {
              removed.current = true;
              onRemove();
            }}
          >
            Remove
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* -------------------------------------------------------------------------------------------- */
/* The panel                                                                                    */
/* -------------------------------------------------------------------------------------------- */

type SharePanelProps = Omit<React.ComponentProps<"div">, "children"> & {
  people: SharePerson[];
  /** What people can be allowed to do, from least to most. Default view, comment and edit. */
  roles?: ShareOption[];
  /** The role new people start with. Default the first of `roles`. */
  defaultRole?: string;
  /** Shows the invite box. Return a promise, and the addresses stay until it's done. */
  onInvite?: (invite: ShareInvite) => unknown;
  onRoleChange?: (id: string, role: string) => void;
  onRemove?: (id: string) => void;
  /** Who can open the link: the value of one of `accessOptions`. Leave out to hide this part. */
  access?: string;
  /** Default "Only people invited" (`invited`) and "Anyone with the link" (`link`). */
  accessOptions?: ShareOption[];
  onAccessChange?: (access: string) => void;
  /** What people with the link can do. Shown for any access but the first. */
  linkRole?: string;
  onLinkRoleChange?: (role: string) => void;
  /** Adds a button that copies it. */
  link?: string;
};

function SharePanel({
  people,
  roles = defaultRoles,
  defaultRole = roles[0]?.value ?? "",
  onInvite,
  onRoleChange,
  onRemove,
  access,
  accessOptions = defaultAccess,
  onAccessChange,
  linkRole,
  onLinkRoleChange,
  link,
  className,
  ...props
}: SharePanelProps) {
  const reduced = useReducedMotionConfig();
  const heading = React.useId();
  const list = React.useRef<HTMLUListElement>(null);
  const [emails, setEmails] = React.useState<string[]>([]);
  const [role, setRole] = React.useState(defaultRole);
  const [problem, setProblem] = React.useState("");
  const [done, setDone] = React.useState("");
  const [sending, setSending] = React.useState(false);

  const check = (text: string) => {
    // "Ana Prata <ana@wren.example>", as copied from a mail app.
    const email = (/<([^<>]+)>\s*$/.exec(text)?.[1] ?? text).trim().toLowerCase();
    if (!EMAIL.test(email)) {
      setProblem(`“${text}” isn't an email address.`);
      return false;
    }
    if (people.some((person) => person.email?.toLowerCase() === email)) {
      setProblem(`${email} already has access.`);
      return false;
    }
    return email;
  };

  const invite = async () => {
    if (sending) return;
    if (emails.length === 0) {
      setProblem((now) => now || "Add an email address first.");
      return;
    }
    setSending(true);
    setProblem("");
    try {
      await onInvite?.({ emails, role });
      setDone(emails.length === 1 ? `Invited ${emails[0]}.` : `Invited ${emails.length} people.`);
      setEmails([]);
    } catch {
      setProblem("The invites weren't sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  const option = accessOptions.find(({ value }) => value === access);
  const shut = access === accessOptions[0]?.value;

  return (
    <div data-slot="share-panel" className={cn("grid min-w-0 gap-5", className)} {...props}>
      {onInvite && (
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            void invite();
          }}
        >
          <div className="flex flex-wrap items-start gap-2 sm:flex-nowrap">
            <Field invalid={problem !== ""} className="min-w-0 flex-1 basis-full sm:basis-auto">
              <FieldLabel className="sr-only">Invite by email</FieldLabel>
              <TagInput
                value={emails}
                onValueChange={(next) => {
                  setEmails(next);
                  setDone("");
                }}
                validate={check}
                // Runs before the address is checked, so it only clears the last problem.
                onKeyDown={() => problem && setProblem("")}
                placeholder="Email addresses"
                inputMode="email"
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                wrapperClassName="max-h-32 overflow-y-auto"
              />
            </Field>
            <Choice
              label="New people"
              options={roles}
              value={role}
              onValueChange={setRole}
              className="h-10 border border-input bg-surface px-3"
            />
            <Button type="submit" loading={sending} className="ml-auto">
              Invite
            </Button>
          </div>
          <p
            role="status"
            className={cn(
              "min-h-5 text-sm",
              problem ? "text-destructive" : "text-muted-foreground",
            )}
          >
            {problem || done}
          </p>
        </form>
      )}

      <section aria-labelledby={heading} className="grid min-w-0 gap-1">
        <h3 id={heading} className="text-sm font-medium">
          People with access
        </h3>
        <ul
          ref={list}
          tabIndex={-1}
          aria-labelledby={heading}
          className="-mx-2 max-h-72 overflow-y-auto px-2 outline-none"
        >
          <AnimatePresence initial={false}>
            {people.map((person) => (
              <motion.li
                key={person.id}
                initial={reduced ? { opacity: 0 } : { height: 0, opacity: 0 }}
                animate={reduced ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                exit={{
                  ...(reduced ? {} : { height: 0 }),
                  opacity: 0,
                  transition: { duration: duration.base, ease: ease.smooth },
                }}
                transition={spring.smooth}
                // Room at the sides for focus rings, which would be cut off otherwise.
                className="-mx-1 overflow-hidden px-1"
              >
                <div className="flex items-center gap-3 py-2">
                  <Avatar
                    size="sm"
                    aria-hidden="true"
                    className={cn(person.pending && "opacity-50")}
                  >
                    {person.avatar && <AvatarImage src={person.avatar} alt="" />}
                    <AvatarFallback name={person.name} />
                  </Avatar>
                  <div className="grid min-w-0 flex-1 text-sm">
                    <span className="truncate font-medium">
                      {person.name}
                      {person.you && <span className="text-muted-foreground"> (you)</span>}
                    </span>
                    {(person.pending || (person.email && person.email !== person.name)) && (
                      <span className="truncate text-xs text-muted-foreground">
                        {[
                          person.email !== person.name && person.email,
                          person.pending && "Hasn't joined yet",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </div>
                  {person.owner ? (
                    <span className="shrink-0 px-2 text-sm text-muted-foreground">Owner</span>
                  ) : (
                    <Choice
                      label={person.name}
                      options={roles}
                      value={person.role}
                      onValueChange={onRoleChange && ((next) => onRoleChange(person.id, next))}
                      onRemove={
                        onRemove &&
                        (() => {
                          onRemove(person.id);
                          requestAnimationFrame(() => list.current?.focus());
                        })
                      }
                    />
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      </section>

      {(option || link) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-3 border-t pt-4">
          {option && (
            <>
              <AccessIcon shut={shut} />
              <div className="grid min-w-0 flex-1 justify-items-start text-sm">
                <Choice
                  label="Who can open the link"
                  options={accessOptions}
                  value={option.value}
                  onValueChange={onAccessChange}
                  className="-ml-2 h-7 font-medium text-foreground"
                />
                {option.description && (
                  <span className="text-xs text-muted-foreground">{option.description}</span>
                )}
              </div>
              {!shut && linkRole !== undefined && (
                <Choice
                  label="People with the link"
                  options={roles}
                  value={linkRole}
                  onValueChange={onLinkRoleChange}
                />
              )}
            </>
          )}
          {link && (
            <CopyButton
              value={link}
              label="Copy link"
              copiedLabel="Copied"
              variant="outline"
              size="sm"
              showLabel
              className="ml-auto max-sm:w-full"
            />
          )}
        </div>
      )}
    </div>
  );
}

/** A padlock whose shackle lifts as the link opens up. */
function AccessIcon({ shut }: { shut: boolean }) {
  const reduced = useReducedMotionConfig();
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-full transition-colors duration-(--duration-slow)",
        shut
          ? "bg-muted text-muted-foreground"
          : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4 overflow-visible"
      >
        <rect x="4" y="11" width="16" height="10" rx="2" />
        <motion.path
          initial={false}
          animate={{ d: shut ? "M8 11V7a4 4 0 0 1 8 0v4" : "M8 11V5a4 4 0 0 1 8 0v1" }}
          transition={reduced ? { duration: 0 } : spring.bouncy}
        />
      </svg>
    </span>
  );
}

type ShareDialogProps = SharePanelProps & {
  /** What's being shared, for the title. */
  name: string;
  /** A line under the title. */
  description?: React.ReactNode;
  /** The button that opens it. */
  children?: React.ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

function ShareDialog({
  name,
  description,
  children,
  open,
  defaultOpen,
  onOpenChange,
  ...panel
}: ShareDialogProps) {
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {children && <DialogTrigger asChild>{children}</DialogTrigger>}
      <DialogContent {...(description ? {} : { "aria-describedby": undefined })}>
        <DialogHeader>
          <DialogTitle>Share “{name}”</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <SharePanel {...panel} />
      </DialogContent>
    </Dialog>
  );
}

export {
  ShareDialog,
  type ShareDialogProps,
  type ShareInvite,
  type ShareOption,
  SharePanel,
  type SharePanelProps,
  type SharePerson,
};
