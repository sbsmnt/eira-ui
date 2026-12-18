// biome-ignore-all lint/a11y/useFocusableInteractive: the search field or the list has focus and points at the options
"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * A compact picker for the AI model that answers, showing what each one is good at and what it
 * costs.
 *
 *   <ModelSelector models={models} value={model} onValueChange={setModel} />
 *
 *   <ModelSelector models={models} value={model} onValueChange={setModel}>
 *     <label>Think longer <Switch /></label>
 *   </ModelSelector>
 *
 * It's sized to sit in a PromptInput's toolbar. Models with a `provider` are grouped under it,
 * and the panel beside the list follows the one you're on, with its context window, prices and
 * features. Search appears once there are more than six. Whatever you put inside shows under
 * the list, for settings that go with the model.
 */

type AiModel = {
  id: string;
  name: string;
  /** Who makes it. Models with the same one sit together. */
  provider?: string;
  icon?: React.ReactNode;
  /** A few words on what it's good at. */
  description?: string;
  /** A short tag beside the name, such as "New". */
  badge?: string;
  /** How many tokens it can take in at once. */
  contextWindow?: number;
  /** The price of a million tokens, going in and coming out. */
  price?: { input: number; output: number };
  /** What it can do, such as "Images" or "Tools". */
  features?: string[];
  disabled?: boolean;
  /** Why it can't be picked, such as "Needs the Team plan". */
  disabledReason?: string;
};

type ModelSelectorProps = Omit<
  React.ComponentProps<"button">,
  "value" | "defaultValue" | "children"
> & {
  models: AiModel[];
  /** The chosen model's id. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** What the button is called, before the model's name. Default "Model". */
  label?: string;
  placeholder?: string;
  /** Shows the search field. By default, when there are more than six models. */
  searchable?: boolean;
  /** The currency of the prices. Default "USD". */
  currency?: string;
  /** For numbers, such as "pt-PT". Fixed by default, so the server and browser agree. */
  locale?: string;
  /** Settings that go with the model, shown under the list. */
  children?: React.ReactNode;
};

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

const matches = (model: AiModel, query: string) => {
  const text = plain(
    [model.name, model.provider, model.description, ...(model.features ?? [])].join(" "),
  );
  return plain(query)
    .split(/\s+/)
    .every((word) => text.includes(word));
};

function Details({
  model,
  id,
  currency,
  locale,
}: {
  model: AiModel;
  id: string;
  currency: string;
  locale?: string;
}) {
  const tokens = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const money = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const facts = [
    model.contextWindow !== undefined && [
      "Context",
      `${tokens.format(model.contextWindow)} tokens`,
    ],
    model.price && ["Input", `${money.format(model.price.input)} per 1M`],
    model.price && ["Output", `${money.format(model.price.output)} per 1M`],
  ].filter((fact): fact is string[] => Boolean(fact));

  return (
    <div id={id} className="grid content-start gap-3">
      <p className="truncate font-medium">{model.name}</p>
      {model.disabled && model.disabledReason && (
        <p className="text-xs text-amber-700 dark:text-amber-400">{model.disabledReason}</p>
      )}
      {facts.length > 0 && (
        <dl className="grid gap-1.5 text-xs">
          {facts.map(([name, value]) => (
            <div key={name} className="flex justify-between gap-3">
              <dt className="text-muted-foreground">{name}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {model.features && model.features.length > 0 && (
        <ul aria-label="Features" className="flex flex-wrap gap-1">
          {model.features.map((feature) => (
            <li
              key={feature}
              className="rounded-md bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              {feature}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ModelSelector({
  models,
  value: valueProp,
  defaultValue,
  onValueChange,
  label = "Model",
  placeholder = "Choose a model",
  searchable = models.length > 6,
  currency = "USD",
  locale = "en",
  children,
  className,
  ...props
}: ModelSelectorProps) {
  const id = React.useId();
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const value = valueProp ?? uncontrolled;
  const selected = models.find((model) => model.id === value);
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState<string | null>(null);

  const found = query.trim() ? models.filter((model) => matches(model, query.trim())) : models;
  const groups = new Map<string, AiModel[]>();
  for (const model of found) {
    const provider = model.provider ?? "";
    groups.set(provider, [...(groups.get(provider) ?? []), model]);
  }
  // In the order they're drawn, so the arrow keys don't jump about.
  const ordered = [...groups.values()].flat();
  const current = ordered.find((model) => model.id === active) ?? ordered[0];
  const hasDetails = models.some((model) => model.contextWindow || model.price || model.features);
  const optionId = (model: AiModel) => `${id}-option-${models.indexOf(model)}`;

  function change(next: boolean) {
    setOpen(next);
    if (!next) return;
    setQuery("");
    setActive(value ?? null);
  }

  function choose(model: AiModel | undefined) {
    if (!model || model.disabled) return;
    if (valueProp === undefined) setUncontrolled(model.id);
    if (model.id !== value) onValueChange?.(model.id);
    setOpen(false);
  }

  function goTo(model: AiModel | undefined) {
    if (!model) return;
    setActive(model.id);
    document.getElementById(optionId(model))?.scrollIntoView({ block: "nearest" });
  }

  const keyboard = {
    "aria-activedescendant": current ? optionId(current) : undefined,
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.nativeEvent.isComposing) return;
      const index = current ? ordered.indexOf(current) : -1;
      const count = ordered.length;
      if (event.key === "ArrowDown") goTo(ordered[(index + 1) % count]);
      else if (event.key === "ArrowUp") goTo(ordered[(index - 1 + count) % count]);
      else if (event.key === "Enter") choose(current);
      // In the search field these belong to the text.
      else if (event.key === "Home" && !searchable) goTo(ordered[0]);
      else if (event.key === "End" && !searchable) goTo(ordered.at(-1));
      else return;
      event.preventDefault();
    },
  };

  // When it opens, the chosen model may be below the fold.
  const revealSelected = React.useCallback((node: HTMLElement | null) => {
    node
      ?.querySelector<HTMLElement>("[role=option][aria-selected=true]")
      ?.scrollIntoView({ block: "nearest" });
  }, []);

  return (
    <Popover open={open} onOpenChange={change}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="model-selector"
          aria-label={`${label}: ${selected?.name ?? placeholder}`}
          className={cn(
            "group inline-flex h-8 min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 text-sm text-muted-foreground outline-none",
            "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground",
            "focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
            className,
          )}
          {...props}
        >
          <span className="grid min-w-0 overflow-hidden [&>*]:col-start-1 [&>*]:row-start-1">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={selected?.id ?? ""}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{ duration: duration.base, ease: ease.smooth }}
                className="flex min-w-0 items-center gap-1.5"
              >
                {selected?.icon}
                <span className="truncate">{selected?.name ?? placeholder}</span>
              </motion.span>
            </AnimatePresence>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="size-3.5! opacity-70 [transition:rotate_var(--duration-slow)_var(--ease-spring)] group-data-[state=open]:rotate-180"
          >
            <path d="m4 6 4 4 4-4" />
          </svg>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={label}
        className={cn("overflow-hidden p-0", hasDetails ? "w-72 sm:w-120" : "w-72")}
      >
        <div className="flex flex-col sm:flex-row">
          <div className="min-w-0 flex-1">
            {searchable && (
              <input
                type="text"
                role="combobox"
                aria-label="Search models"
                aria-expanded="true"
                aria-controls={`${id}-list`}
                aria-autocomplete="list"
                placeholder="Search models"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setActive(null);
                }}
                {...keyboard}
                className="h-10 w-full border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
              />
            )}
            <div
              ref={revealSelected}
              id={`${id}-list`}
              role="listbox"
              aria-label={label}
              tabIndex={searchable ? -1 : 0}
              {...(!searchable && keyboard)}
              className="max-h-64 overflow-y-auto overscroll-contain p-1 outline-none sm:max-h-80"
            >
              <LayoutGroup id={id}>
                {[...groups].map(([provider, inside], index) => (
                  // biome-ignore lint/a11y/useSemanticElements: a fieldset has no place in a listbox
                  <div
                    key={provider}
                    role="group"
                    aria-labelledby={provider ? `${id}-group-${index}` : undefined}
                  >
                    {provider && (
                      <div
                        id={`${id}-group-${index}`}
                        role="presentation"
                        className="px-2 pt-2 pb-1 text-xs font-medium text-muted-foreground"
                      >
                        {provider}
                      </div>
                    )}
                    {inside.map((model) => (
                      // biome-ignore lint/a11y/useKeyWithClickEvents: the keyboard is handled for the whole list
                      <div
                        key={model.id}
                        id={optionId(model)}
                        role="option"
                        aria-selected={model.id === value}
                        aria-disabled={model.disabled || undefined}
                        aria-describedby={
                          model === current && hasDetails ? `${id}-details` : undefined
                        }
                        data-active={model === current || undefined}
                        // Keeps the focus where the keyboard works.
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseMove={() => {
                          if (model !== current) setActive(model.id);
                        }}
                        onClick={() => choose(model)}
                        className="relative flex cursor-pointer items-start gap-2 rounded-md py-1.5 pr-8 pl-2 select-none aria-disabled:cursor-not-allowed [&_svg]:size-4 [&_svg]:shrink-0"
                      >
                        {model === current && (
                          <motion.span
                            layoutId="highlight"
                            aria-hidden="true"
                            transition={reduced ? { duration: 0 } : spring.snappy}
                            className="absolute inset-0 rounded-md bg-accent"
                          />
                        )}
                        {model.icon && (
                          <span
                            className={cn(
                              "relative mt-0.5 text-muted-foreground",
                              model.disabled && "opacity-50",
                            )}
                          >
                            {model.icon}
                          </span>
                        )}
                        <span
                          className={cn("relative grid min-w-0", model.disabled && "opacity-50")}
                        >
                          <span className="flex items-center gap-1.5">
                            <span className="truncate">{model.name}</span>
                            {model.badge && (
                              <span className="rounded-full bg-primary/12 px-1.5 text-[0.6875rem] leading-4 font-medium text-primary">
                                {model.badge}
                              </span>
                            )}
                          </span>
                          {model.description && (
                            <span className="text-xs text-muted-foreground">
                              {model.description}
                            </span>
                          )}
                        </span>
                        {model.id === value && (
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="absolute top-2 right-2 text-primary"
                          >
                            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                          </svg>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </LayoutGroup>
              {ordered.length === 0 && (
                <p className="px-2 py-6 text-center text-muted-foreground">No models found.</p>
              )}
            </div>
          </div>
          {hasDetails && (
            <div className="min-h-32 border-t bg-muted/40 p-3 sm:w-48 sm:border-t-0 sm:border-l">
              {current && (
                <Details id={`${id}-details`} model={current} currency={currency} locale={locale} />
              )}
            </div>
          )}
        </div>
        {children && <div className="border-t p-3">{children}</div>}
      </PopoverContent>
    </Popover>
  );
}

export { type AiModel, ModelSelector, type ModelSelectorProps };
