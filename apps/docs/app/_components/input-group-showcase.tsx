"use client";

import { Field, FieldError, FieldLabel } from "@eira/ui/components/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from "@eira/ui/components/input-group";
import { Kbd } from "@eira/ui/components/kbd";
import { toast } from "@eira/ui/components/toast";
import { ArrowUp, AtSign, Check, Copy, Paperclip, Search } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Demo } from "~/app/_components/demo";

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <InputGroupButton
      size="icon-xs"
      aria-label={copied ? "Copied" : "Copy link"}
      onClick={() => {
        void navigator.clipboard?.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1400);
      }}
    >
      <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          <motion.span
            key={copied ? "done" : "copy"}
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.4, opacity: 0 }}
            className="flex"
          >
            {copied ? <Check className="text-primary" /> : <Copy />}
          </motion.span>
        </AnimatePresence>
      </span>
    </InputGroupButton>
  );
}

function HandleField() {
  const [handle, setHandle] = useState("eira!");
  const invalid = !/^[a-z0-9_]{3,15}$/.test(handle);
  return (
    <Field invalid={invalid} className="w-full max-w-xs">
      <FieldLabel>Handle</FieldLabel>
      <InputGroup>
        <InputGroupAddon>
          <AtSign />
        </InputGroupAddon>
        <InputGroupInput value={handle} onChange={(event) => setHandle(event.target.value)} />
        <InputGroupAddon align="inline-end">
          <InputGroupText className="tabular-nums">{handle.length}/15</InputGroupText>
        </InputGroupAddon>
      </InputGroup>
      <FieldError>3 to 15 lowercase letters, numbers or underscores.</FieldError>
    </Field>
  );
}

export function InputGroupShowcase() {
  const [message, setMessage] = useState("");
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-2">
      <Demo
        title="Prefixes, icons and buttons"
        description="The group takes the focus ring as one input, and addon icons light up while you type. Clicking beside the text focuses the field."
        className="grid gap-4"
      >
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput placeholder="Search components…" aria-label="Search components" />
          <InputGroupAddon align="inline-end">
            <Kbd>⌘K</Kbd>
          </InputGroupAddon>
        </InputGroup>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText>https://</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput defaultValue="eira.design/r/button.json" aria-label="Registry URL" />
          <InputGroupAddon align="inline-end">
            <CopyButton value="https://eira.design/r/button.json" />
          </InputGroupAddon>
        </InputGroup>
        <InputGroup className="max-w-48">
          <InputGroupInput type="number" defaultValue={24} aria-label="Price" />
          <InputGroupAddon align="inline-end">
            <InputGroupText>EUR</InputGroupText>
          </InputGroupAddon>
        </InputGroup>
      </Demo>
      <Demo
        title="Validation and a composer"
        description="In a Field, the whole group turns red and shakes once when the value becomes invalid. A textarea can carry a toolbar below it."
        className="grid gap-6"
      >
        <HandleField />
        <InputGroup>
          <InputGroupTextarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Write a message…"
            aria-label="Message"
          />
          <InputGroupAddon align="block-end">
            <InputGroupButton size="icon-xs" aria-label="Attach a file">
              <Paperclip />
            </InputGroupButton>
            <InputGroupText className="ml-auto tabular-nums">{message.length}/280</InputGroupText>
            <InputGroupButton
              variant="primary"
              size="icon-xs"
              className="rounded-full"
              aria-label="Send"
              disabled={!message.trim()}
              onClick={() => {
                toast("Message sent");
                setMessage("");
              }}
            >
              <ArrowUp />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </Demo>
    </div>
  );
}
