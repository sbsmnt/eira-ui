"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The message box of a chat with an AI model: a field that grows as you type, attachments,
 * a toolbar, and a send button that turns into stop while a reply streams in.
 *
 *   <PromptInput value={text} onValueChange={setText} onSubmit={send} status={status} onStop={stop}>
 *     <PromptInputAttachments>
 *       {files.map((file) => (
 *         <PromptInputAttachment key={file.name} name={file.name} onRemove={() => remove(file)} />
 *       ))}
 *     </PromptInputAttachments>
 *     <PromptInputTextarea placeholder="Ask anything…" />
 *     <PromptInputToolbar>
 *       <PromptInputButton aria-label="Attach a file"><Paperclip /></PromptInputButton>
 *       <PromptInputSubmit />
 *     </PromptInputToolbar>
 *   </PromptInput>
 *
 * Enter sends and Shift+Enter starts a new line; while someone is composing with an input
 * method (Japanese, Chinese…) Enter is left alone. The field grows up to `maxRows` and then
 * scrolls. The submit button morphs between an arrow, a spinner and a stop square, and
 * attachments pop in and out.
 */

type PromptStatus = "idle" | "submitting" | "streaming" | "error";

type PromptInputContextValue = {
  value: string;
  setValue: (value: string) => void;
  status: PromptStatus;
  disabled: boolean;
  submit: () => void;
  stop?: () => void;
  canSubmit: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
};

const PromptInputContext = React.createContext<PromptInputContextValue | null>(null);

function usePromptInput() {
  const context = React.useContext(PromptInputContext);
  if (!context) throw new Error("PromptInput parts must be used inside a PromptInput.");
  return context;
}

type PromptInputProps = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Runs with the trimmed text on Enter or the send button. Clears the field when uncontrolled. */
  onSubmit?: (value: string) => void;
  /** "submitting" shows a spinner; "streaming" turns send into stop. */
  status?: PromptStatus;
  /** Stops the reply; called by the submit button while streaming. */
  onStop?: () => void;
  disabled?: boolean;
  /** Allow sending with an empty field, e.g. when there are attachments. */
  allowEmpty?: boolean;
};

function PromptInput({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  onSubmit,
  status = "idle",
  onStop,
  disabled = false,
  allowEmpty = false,
  className,
  children,
  ...props
}: PromptInputProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const setValue = (next: string) => {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  };

  const busy = status === "submitting" || status === "streaming";
  const canSubmit = !disabled && !busy && (allowEmpty || value.trim().length > 0);

  const submit = () => {
    if (!canSubmit) return;
    onSubmit?.(value.trim());
    if (valueProp === undefined) setUncontrolled("");
  };

  return (
    <PromptInputContext.Provider
      value={{ value, setValue, status, disabled, submit, stop: onStop, canSubmit, textareaRef }}
    >
      <form
        data-slot="prompt-input"
        data-status={status}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        // Clicking the box's padding or toolbar gaps focuses the field, like a real input.
        onPointerDown={(event) => {
          const target = event.target as HTMLElement;
          if (target === event.currentTarget || target.dataset.slot === "prompt-input-toolbar") {
            event.preventDefault();
            textareaRef.current?.focus();
          }
        }}
        className={cn(
          "grid cursor-text gap-2 rounded-xl border bg-surface p-2 shadow-xs",
          "transition-[border-color,box-shadow] duration-(--duration-fast) ease-(--ease-smooth)",
          "hover:border-ring/60 has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-3 has-[textarea:focus-visible]:ring-ring/25",
          status === "error" && "border-destructive",
          disabled && "cursor-not-allowed opacity-60",
          className,
        )}
        {...props}
      >
        {children}
      </form>
    </PromptInputContext.Provider>
  );
}

type PromptInputTextareaProps = Omit<React.ComponentProps<"textarea">, "value"> & {
  /** Rows before the field starts scrolling. Defaults to 8. */
  maxRows?: number;
  /** Rows when empty. Defaults to 1. */
  minRows?: number;
};

function PromptInputTextarea({
  maxRows = 8,
  minRows = 1,
  className,
  onKeyDown,
  onChange,
  ref,
  ...props
}: PromptInputTextareaProps) {
  const { value, setValue, submit, disabled, textareaRef } = usePromptInput();

  // Grow with the text: measure the content, then clamp between the min and max rows.
  React.useLayoutEffect(() => {
    const node = textareaRef.current;
    if (!node || value === undefined) return;
    const style = getComputedStyle(node);
    const line = Number.parseFloat(style.lineHeight) || 20;
    const padding = Number.parseFloat(style.paddingTop) + Number.parseFloat(style.paddingBottom);
    node.style.height = "auto";
    const height = Math.min(
      Math.max(node.scrollHeight, line * minRows + padding),
      line * maxRows + padding,
    );
    node.style.height = `${height}px`;
    node.style.overflowY = node.scrollHeight > height ? "auto" : "hidden";
  }, [value, minRows, maxRows, textareaRef]);

  return (
    <textarea
      ref={(node) => {
        textareaRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      }}
      data-slot="prompt-input-textarea"
      rows={minRows}
      value={value}
      disabled={disabled}
      aria-label={props["aria-label"] ?? (props.placeholder ? undefined : "Message")}
      onChange={(event) => {
        setValue(event.target.value);
        onChange?.(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.defaultPrevented) return;
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
          event.preventDefault();
          submit();
        }
      }}
      className={cn(
        "w-full resize-none bg-transparent px-2 py-1.5 text-sm leading-6 outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed [scrollbar-width:thin]",
        className,
      )}
      {...props}
    />
  );
}

/** A row under the field: put buttons on the left; PromptInputSubmit pushes itself right. */
function PromptInputToolbar({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="prompt-input-toolbar"
      className={cn("flex items-center gap-1", className)}
      {...props}
    />
  );
}

/** A small ghost button for the toolbar, such as attach or a model picker. */
function PromptInputButton({
  className,
  type = "button",
  ...props
}: React.ComponentProps<"button">) {
  const { disabled } = usePromptInput();
  return (
    <button
      data-slot="prompt-input-button"
      type={type}
      disabled={disabled || props.disabled}
      className={cn(
        "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground outline-none [&_svg]:size-4",
        "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
        "disabled:pointer-events-none disabled:opacity-50 aria-pressed:bg-accent aria-pressed:text-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Send, or stop while a reply streams in. The icon morphs between the two. */
function PromptInputSubmit({
  className,
  sendLabel = "Send",
  stopLabel = "Stop",
  sendingLabel = "Sending",
  ...props
}: Omit<React.ComponentProps<"button">, "type" | "onClick" | "children"> & {
  sendLabel?: string;
  stopLabel?: string;
  /** The button's name while a message is being sent. */
  sendingLabel?: string;
}) {
  const { status, canSubmit, stop } = usePromptInput();
  const reduced = useReducedMotionConfig();
  const streaming = status === "streaming";
  const submitting = status === "submitting";
  const icon = streaming ? "stop" : submitting ? "spinner" : "send";
  const enabled = streaming ? !!stop : canSubmit;

  return (
    <motion.button
      data-slot="prompt-input-submit"
      type={streaming ? "button" : "submit"}
      aria-label={streaming ? stopLabel : submitting ? sendingLabel : sendLabel}
      aria-busy={submitting || undefined}
      disabled={!enabled}
      onClick={streaming ? () => stop?.() : undefined}
      whileTap={reduced || !enabled ? undefined : { scale: 0.9 }}
      transition={spring.snappy}
      className={cn(
        "ml-auto inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg outline-none",
        "transition-[background-color,color,opacity] duration-(--duration-fast)",
        "bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface",
        "disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground",
        streaming && "bg-foreground text-background hover:bg-foreground/85",
        className,
      )}
      {...(props as React.ComponentProps<typeof motion.button>)}
    >
      <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false}>
          <motion.span
            key={icon}
            className="flex"
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: -45 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.4, rotate: 45 }}
            transition={spring.snappy}
          >
            {icon === "stop" ? (
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
                <rect x="3" y="3" width="10" height="10" rx="2" fill="currentColor" />
              </svg>
            ) : icon === "spinner" ? (
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                className="size-4"
                animate={reduced ? undefined : { rotate: 360 }}
                transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
              >
                <path d="M8 2a6 6 0 1 1-6 6" />
              </motion.svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4"
              >
                <path d="M8 13V3M3.5 7.5 8 3l4.5 4.5" />
              </svg>
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

/** A row of attached files above the field. Renders nothing while empty. */
function PromptInputAttachments({ className, children, ...props }: React.ComponentProps<"ul">) {
  const items = React.Children.toArray(children);
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && (
        <motion.ul
          key="attachments"
          data-slot="prompt-input-attachments"
          aria-label="Attachments"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={spring.smooth}
          className={cn("-mx-0.5 flex flex-wrap gap-1.5 overflow-hidden px-0.5 pt-0.5", className)}
          {...(props as React.ComponentProps<typeof motion.ul>)}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {items}
          </AnimatePresence>
        </motion.ul>
      )}
    </AnimatePresence>
  );
}

type PromptInputAttachmentProps = Omit<React.ComponentProps<typeof motion.li>, "children"> & {
  name: string;
  /** A second line, such as the size or "Uploading…". */
  detail?: React.ReactNode;
  /** A thumbnail or file icon. */
  preview?: React.ReactNode;
  onRemove?: () => void;
};

function PromptInputAttachment({
  name,
  detail,
  preview,
  onRemove,
  className,
  ...props
}: PromptInputAttachmentProps) {
  const reduced = useReducedMotionConfig();
  return (
    <motion.li
      data-slot="prompt-input-attachment"
      layout
      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
      transition={spring.snappy}
      className={cn(
        "group/attachment relative flex max-w-56 items-center gap-2 rounded-lg border bg-muted/40 py-1 pr-1 pl-1",
        className,
      )}
      {...props}
    >
      <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md bg-background text-muted-foreground [&_img]:size-full [&_img]:object-cover [&_svg]:size-4">
        {preview ?? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
            <path d="M14 3v5h5" />
          </svg>
        )}
      </span>
      <span className="grid min-w-0 text-xs leading-tight">
        <span className="truncate font-medium text-foreground">{name}</span>
        {detail && <span className="truncate text-muted-foreground">{detail}</span>}
      </span>
      {onRemove && (
        <button
          type="button"
          aria-label={`Remove ${name}`}
          onClick={onRemove}
          className="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            className="size-3.5"
          >
            <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
          </svg>
        </button>
      )}
    </motion.li>
  );
}

export {
  PromptInput,
  PromptInputAttachment,
  type PromptInputAttachmentProps,
  PromptInputAttachments,
  PromptInputButton,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputTextareaProps,
  PromptInputToolbar,
  type PromptStatus,
};
