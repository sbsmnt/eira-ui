"use client";

import * as React from "react";
import { ComboboxList, type ComboboxOption, comboboxOptionId } from "@/components/ui/combobox";
import { useFieldControlProps } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/**
 * A field that suggests addresses as you type, from any address service you like.
 *
 *   <Field>
 *     <FieldLabel>Address</FieldLabel>
 *     <AddressAutocomplete
 *       search={(query, { signal }) =>
 *         fetch(`/api/addresses?q=${encodeURIComponent(query)}`, { signal }).then((r) => r.json())
 *       }
 *       onAddressSelect={(address) => fillForm(address)}
 *     />
 *   </Field>
 *
 * `search` returns suggestions. If your service only gives the full address in a second request,
 * as Google Places does, do that in `resolve`; both get the same `session` id until an address is
 * picked, for services that bill by session. Call the service from your own server, so its key
 * stays off the page, and show the credit it asks for with `attribution`.
 *
 * It waits for a pause in typing, cancels requests that are out of date and remembers answers.
 * An address that isn't found can still be typed by hand: the text is kept as it is.
 */

type Address = {
  /** Street and number. */
  line1?: string;
  /** Flat, floor or building. */
  line2?: string;
  city?: string;
  /** State, province or district. */
  region?: string;
  postalCode?: string;
  /** Two-letter country code, such as "PT". */
  country?: string;
};

type AddressSuggestion = {
  id: string;
  /** The main line, usually street and number. */
  label: string;
  /** The rest, such as town and country. */
  description?: string;
  /** The full address, if the service already gave it. */
  address?: Address;
};

type AddressRequest = {
  /** Aborts when the request is no longer needed. */
  signal: AbortSignal;
  /** Stays the same from the first letter until an address is picked. */
  session: string;
};

type AddressAutocompleteProps = Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "type"
> & {
  /** Finds suggestions for what's been typed. */
  search: (query: string, request: AddressRequest) => Promise<AddressSuggestion[]>;
  /** Gets the full address for a suggestion that came without one. */
  resolve?: (suggestion: AddressSuggestion, request: AddressRequest) => Promise<Address>;
  onAddressSelect?: (address: Address, suggestion: AddressSuggestion) => void;
  /** The text in the field. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Letters needed before it searches. Default 3. */
  minLength?: number;
  /** The pause in typing to wait for, in ms. Default 250. */
  debounce?: number;
  /** Text to translate. */
  labels?: Partial<typeof defaultLabels>;
  /** The service's credit, shown under the suggestions. */
  attribution?: React.ReactNode;
  /** Classes for the box around the field. */
  wrapperClassName?: string;
};

const defaultLabels = {
  searching: "Searching…",
  empty: "No address found. You can type it in full.",
  error: "Couldn't look up addresses.",
  retry: "Try again",
  found: (count: number) => `${count} ${count === 1 ? "address" : "addresses"} found`,
};

type Results = { query: string; items: AddressSuggestion[] };

const newSession = () =>
  Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join("");

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The text with the typed words in bold. */
function Matched({ text, query }: { text: string; query: string }) {
  const words = query
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(escapeRegExp);
  if (words.length === 0) return text;
  // With one capture group, every second part is a match.
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return parts.map((part, index) =>
    index % 2 ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: the parts have no identity but their place
      <strong key={index} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    ),
  );
}

function AddressAutocomplete({
  search,
  resolve,
  onAddressSelect,
  value: valueProp,
  defaultValue = "",
  onValueChange,
  minLength = 3,
  debounce = 250,
  labels: labelsProp,
  attribution,
  className,
  wrapperClassName,
  ref,
  onKeyDown,
  onFocus,
  onBlur,
  ...props
}: AddressAutocompleteProps) {
  const labels = { ...defaultLabels, ...labelsProp };
  const { disabled, readOnly } = useFieldControlProps(props);
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const text = valueProp ?? uncontrolled;

  // What to look up: only what was typed, not text that was picked or set from outside.
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState<string | null>(null);
  const [results, setResults] = React.useState<Results | null>(null);
  const [status, setStatus] = React.useState<"idle" | "loading" | "error">("idle");
  const [attempt, setAttempt] = React.useState(0);
  // A suggestion whose full address is on its way.
  const [resolving, setResolving] = React.useState(false);
  // One whose full address couldn't be fetched, to try again.
  const [failed, setFailed] = React.useState<AddressSuggestion | null>(null);

  const listId = React.useId();
  const input = React.useRef<HTMLInputElement>(null);
  React.useImperativeHandle(ref, () => input.current as HTMLInputElement, []);
  const cache = React.useRef(new Map<string, AddressSuggestion[]>());
  const session = React.useRef<string | null>(null);
  const picking = React.useRef<AbortController | null>(null);
  React.useEffect(() => () => picking.current?.abort(), []);
  // The latest search, so that passing a new function each render doesn't search again.
  const searchRef = React.useRef(search);
  React.useEffect(() => {
    searchRef.current = search;
  });

  const sessionId = () => {
    session.current ??= newSession();
    return session.current;
  };

  const trimmed = query.trim();
  const ready = trimmed.length >= minLength;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` searches again after an error
  React.useEffect(() => {
    if (!ready) {
      setResults(null);
      setStatus("idle");
      return;
    }
    const show = (items: AddressSuggestion[]) => {
      setResults({ query: trimmed, items });
      setActive(items[0]?.id ?? null);
      setStatus("idle");
    };
    const known = cache.current.get(trimmed.toLowerCase());
    if (known) return show(known);

    setStatus("loading");
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        session.current ??= newSession();
        const items = await searchRef.current(trimmed, {
          signal: controller.signal,
          session: session.current,
        });
        if (controller.signal.aborted) return;
        cache.current.set(trimmed.toLowerCase(), items);
        show(items);
      } catch {
        if (controller.signal.aborted) return;
        setResults(null);
        setStatus("error");
      }
    }, debounce);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, ready, debounce, attempt]);

  function setText(next: string) {
    if (valueProp === undefined) setUncontrolled(next);
    onValueChange?.(next);
  }

  async function pick(suggestion: AddressSuggestion) {
    setOpen(false);
    setFailed(null);
    setQuery("");
    setText(suggestion.address?.line1 ?? suggestion.label);

    let address = suggestion.address;
    if (!address && resolve) {
      const controller = new AbortController();
      picking.current?.abort();
      picking.current = controller;
      setResolving(true);
      try {
        address = await resolve(suggestion, { signal: controller.signal, session: sessionId() });
        if (controller.signal.aborted) return;
        if (address.line1) setText(address.line1);
      } catch {
        if (controller.signal.aborted) return;
        setResolving(false);
        setFailed(suggestion);
        setOpen(document.activeElement === input.current);
        return;
      }
      setResolving(false);
    }
    session.current = null;
    onAddressSelect?.(address ?? { line1: suggestion.label }, suggestion);
  }

  const items = results?.items ?? [];
  const shown = open && (failed !== null || (ready && (status !== "idle" || results !== null)));
  const broken = failed !== null || status === "error";

  function choose(id: string) {
    const suggestion = items.find((item) => item.id === id);
    if (suggestion) pick(suggestion);
  }

  function retry() {
    if (failed) pick(failed);
    else setAttempt((count) => count + 1);
  }
  const options: ComboboxOption[] = items.map(({ id, label, description }) => ({
    value: id,
    label,
    description,
  }));

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!ready && !failed) return;
      event.preventDefault();
      if (!shown) return setOpen(true);
      if (broken || items.length === 0) return;
      const index = items.findIndex((item) => item.id === active);
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = index === -1 ? (step > 0 ? 0 : -1) : index + step;
      setActive(items[(next + items.length) % items.length]?.id ?? null);
    } else if (event.key === "Enter" && shown) {
      event.preventDefault();
      if (broken) retry();
      // Not while newer suggestions are on their way: the list is about to change.
      else if (active && status === "idle") choose(active);
    } else if (event.key === "Escape" && shown) {
      event.preventDefault();
      setOpen(false);
    }
  }

  return (
    <Popover open={shown} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <InputGroup data-slot="address-autocomplete" className={wrapperClassName}>
          <InputGroupAddon>
            <span className="relative grid size-4 place-items-center">
              {(status === "loading" && open) || resolving ? (
                <Spinner size="sm" label={labels.searching} />
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="size-4 transition-[scale,opacity] duration-(--duration-base) ease-(--ease-spring) starting:scale-50 starting:opacity-0"
                >
                  <path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
              )}
            </span>
          </InputGroupAddon>
          <InputGroupInput
            ref={input}
            type="text"
            role="combobox"
            // The browser's own address list would cover this one.
            autoComplete="off"
            spellCheck={false}
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={shown ? listId : undefined}
            aria-activedescendant={
              shown && !broken && active && items.length > 0
                ? comboboxOptionId(listId, active)
                : undefined
            }
            aria-busy={status === "loading" || resolving || undefined}
            {...props}
            value={text}
            onChange={(event) => {
              picking.current?.abort();
              setResolving(false);
              setFailed(null);
              setText(event.target.value);
              setQuery(event.target.value);
              setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            onFocus={(event) => {
              onFocus?.(event);
              if (!disabled && !readOnly) setOpen(true);
            }}
            onBlur={(event) => {
              onBlur?.(event);
              setOpen(false);
            }}
            className={cn("pl-2", className)}
          />
          <span role="status" className="sr-only">
            {shown && !broken && status === "idle" && results
              ? items.length > 0
                ? labels.found(items.length)
                : labels.empty
              : ""}
          </span>
        </InputGroup>
      </PopoverAnchor>
      <PopoverContent
        align="start"
        // Focus stays in the field: the list is driven from there.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onMouseDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => {
          const box = input.current?.closest("[data-slot=address-autocomplete]");
          if (box?.contains(event.target as Node)) event.preventDefault();
        }}
        className="w-(--radix-popover-trigger-width) min-w-64 p-0"
      >
        {broken ? (
          <div role="alert" className="flex items-center justify-between gap-3 px-3 py-2.5">
            <span>{labels.error}</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={retry}
              className="cursor-pointer font-medium text-primary underline-offset-4 hover:underline"
            >
              {labels.retry}
            </button>
          </div>
        ) : results ? (
          <div
            data-slot="combobox-scroll"
            className={cn(
              "max-h-72 overflow-y-auto p-1 transition-opacity duration-(--duration-base)",
              // The last answer stays, dimmed, until the next one arrives.
              status === "loading" && "opacity-60",
            )}
          >
            <ComboboxList
              id={listId}
              options={options}
              active={active}
              onActiveChange={setActive}
              isSelected={() => false}
              onChoose={choose}
              emptyText={labels.empty}
              renderLabel={(option) => <Matched text={option.label} query={results.query} />}
            />
          </div>
        ) : (
          <p className="px-3 py-2.5 text-muted-foreground">{labels.searching}</p>
        )}
        {attribution && (
          <div className="border-t px-3 py-2 text-xs text-muted-foreground">{attribution}</div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export {
  type Address,
  AddressAutocomplete,
  type AddressAutocompleteProps,
  type AddressRequest,
  type AddressSuggestion,
};
