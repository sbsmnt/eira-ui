"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  selectTriggerVariants,
} from "@/components/ui/select";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Builds a question out of rules and groups of rules, such as "city is Porto, and orders over 5
 * or spent over 200".
 *
 *   <QueryBuilder fields={fields} value={query} onValueChange={setQuery} />
 *   const shown = rows.filter((row) => matchesQuery(row, query, fields));
 *   <p>{describeQuery(query, fields)}</p>
 *
 * Each group asks for all of its rules or any of them, and can hold groups of its own. A rule
 * without a value yet is left out, rather than matching nothing, so results don't blink away
 * while someone is still choosing.
 *
 * The query is plain data: save it as JSON, send it to a server, or check records with
 * `matchesQuery`. For a row of simple filters above a table, use Filter Bar.
 */

type QueryField = { id: string; label: string } & (
  | { type: "text" | "date" | "boolean" }
  | { type: "number"; unit?: string }
  | { type: "select"; options: { value: string; label: string }[] }
);

type QueryOperator =
  | "contains"
  | "not-contains"
  | "is"
  | "is-not"
  | "starts"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "between"
  | "any"
  | "none"
  | "before"
  | "after"
  | "yes"
  | "no"
  | "empty"
  | "not-empty";

type QueryRule = {
  id: string;
  /** The field's id. */
  field: string;
  operator: QueryOperator;
  /** Text, a number or an ISO date. A list for choices, and two ends for "between". */
  value?: string | number | null | (string | number | null)[];
};

type QueryGroup = {
  id: string;
  /** Whether every rule has to fit, or just one. */
  match: "all" | "any";
  rules: (QueryRule | QueryGroup)[];
};

type OperatorInfo = { value: QueryOperator; label: string; takes: "one" | "two" | "many" | "none" };

const blank: OperatorInfo[] = [
  { value: "empty", label: "is empty", takes: "none" },
  { value: "not-empty", label: "isn't empty", takes: "none" },
];

const operators: Record<QueryField["type"], OperatorInfo[]> = {
  text: [
    { value: "contains", label: "contains", takes: "one" },
    { value: "not-contains", label: "doesn't contain", takes: "one" },
    { value: "is", label: "is", takes: "one" },
    { value: "is-not", label: "isn't", takes: "one" },
    { value: "starts", label: "starts with", takes: "one" },
    ...blank,
  ],
  number: [
    { value: "is", label: "is", takes: "one" },
    { value: "is-not", label: "isn't", takes: "one" },
    { value: "gt", label: "is over", takes: "one" },
    { value: "gte", label: "is at least", takes: "one" },
    { value: "lt", label: "is under", takes: "one" },
    { value: "lte", label: "is at most", takes: "one" },
    { value: "between", label: "is between", takes: "two" },
    ...blank,
  ],
  date: [
    { value: "is", label: "is", takes: "one" },
    { value: "before", label: "is before", takes: "one" },
    { value: "after", label: "is after", takes: "one" },
    { value: "between", label: "is between", takes: "two" },
    ...blank,
  ],
  select: [
    { value: "any", label: "is any of", takes: "many" },
    { value: "none", label: "is none of", takes: "many" },
    ...blank,
  ],
  boolean: [
    { value: "yes", label: "is yes", takes: "none" },
    { value: "no", label: "is no", takes: "none" },
  ],
};

const isGroup = (item: QueryRule | QueryGroup): item is QueryGroup => "rules" in item;

const infoOf = (field: QueryField, operator: QueryOperator) =>
  operators[field.type].find(({ value }) => value === operator);

const given = (value: unknown) => value !== null && value !== undefined && value !== "";

/** Whether a rule has everything it needs to be checked. */
function isComplete(rule: QueryRule, fields: QueryField[]) {
  const field = fields.find(({ id }) => id === rule.field);
  const takes = field && infoOf(field, rule.operator)?.takes;
  if (!takes) return false;
  if (takes === "none") return true;
  if (takes === "one") return given(rule.value) && !Array.isArray(rule.value);
  if (!Array.isArray(rule.value)) return false;
  return takes === "many"
    ? rule.value.length > 0
    : rule.value.length === 2 && rule.value.every(given);
}

/** The query without its unfinished rules and empty groups. Null when there's nothing left. */
function finished(group: QueryGroup, fields: QueryField[]): QueryGroup | null {
  const rules = group.rules.flatMap((item) => {
    if (isGroup(item)) return finished(item, fields) ?? [];
    return isComplete(item, fields) ? item : [];
  });
  return rules.length > 0 ? { ...group, rules } : null;
}

/** A day as "2026-03-09", from a Date, a timestamp or an ISO string. */
function dayOf(value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) return value.slice(0, 10);
  const date = new Date(value as string | number | Date);
  if (Number.isNaN(date.getTime())) return "";
  const two = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

function fits(raw: unknown, rule: QueryRule, field: QueryField) {
  const { operator, value } = rule;
  const nothing = !given(raw) || (Array.isArray(raw) && raw.length === 0);
  if (operator === "empty") return nothing;
  if (operator === "not-empty") return !nothing;
  if (operator === "yes") return raw === true;
  if (operator === "no") return raw !== true;
  if (operator === "any" || operator === "none") {
    const has = (Array.isArray(raw) ? raw : [raw]).some((item) =>
      (value as unknown[]).some((chosen) => String(chosen) === String(item)),
    );
    return operator === "any" ? has : !has;
  }
  if (field.type === "text") {
    const text = String(raw ?? "").toLowerCase();
    const wanted = String(value).toLowerCase();
    if (operator === "contains") return text.includes(wanted);
    if (operator === "not-contains") return !text.includes(wanted);
    if (operator === "starts") return text.startsWith(wanted);
    return (text === wanted) === (operator === "is");
  }
  // Something missing is neither more nor less than anything.
  if (nothing) return operator === "is-not";
  const of = (each: unknown): string | number =>
    field.type === "date" ? dayOf(each) : Number(each);
  const own = of(raw);
  if (own === "" || Number.isNaN(own)) return operator === "is-not";
  if (operator === "between") {
    const ends = (value as unknown[]).map(of).sort((a, b) => (a < b ? -1 : 1));
    return own >= (ends[0] ?? own) && own <= (ends[1] ?? own);
  }
  const wanted = of(value);
  if (operator === "gt" || operator === "after") return own > wanted;
  if (operator === "gte") return own >= wanted;
  if (operator === "lt" || operator === "before") return own < wanted;
  if (operator === "lte") return own <= wanted;
  return (own === wanted) === (operator === "is");
}

/**
 * Whether a record fits the query, read by its keys. Capitals don't matter, and a field can
 * hold a list. An empty query fits everything.
 */
function matchesQuery(record: Record<string, unknown>, query: QueryGroup, fields: QueryField[]) {
  const check = (group: QueryGroup): boolean =>
    group.rules[group.match === "all" ? "every" : "some"]((item) => {
      if (isGroup(item)) return check(item);
      const field = fields.find(({ id }) => id === item.field);
      return !field || fits(record[item.field], item, field);
    });
  const whole = finished(query, fields);
  return !whole || check(whole);
}

/** The query as a sentence, such as "City is Porto or Braga and (Orders is over 5 or …)". */
function describeQuery(query: QueryGroup, fields: QueryField[]): string {
  const rule = (item: QueryRule) => {
    const field = fields.find(({ id }) => id === item.field);
    if (!field) return "";
    const info = infoOf(field, item.operator);
    const start = `${field.label} ${info?.label}`;
    const unit = field.type === "number" && field.unit ? ` ${field.unit}` : "";
    if (info?.takes === "none") return start;
    if (!Array.isArray(item.value)) {
      return `${start} ${field.type === "text" ? `“${item.value}”` : `${item.value}${unit}`}`;
    }
    if (info?.takes === "two") return `${start} ${item.value.join(" and ")}${unit}`;
    const names = item.value.map(
      (value) =>
        (field.type === "select" && field.options.find((each) => each.value === value)?.label) ||
        value,
    );
    const last = names.at(-1);
    const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${last}` : last;
    return `${field.label} ${item.operator === "none" ? "isn't" : "is"} ${list}`;
  };
  const read = (group: QueryGroup): string =>
    group.rules
      .map((item) => {
        if (!isGroup(item)) return rule(item);
        return item.rules.length > 1 ? `(${read(item)})` : read(item);
      })
      .join(group.match === "all" ? " and " : " or ");
  const whole = finished(query, fields);
  return whole ? read(whole) : "";
}

/* -------------------------------------------------------------------------------------------- */
/* Changing it                                                                                  */
/* -------------------------------------------------------------------------------------------- */

function changeGroup(
  group: QueryGroup,
  id: string,
  change: (group: QueryGroup) => QueryGroup,
): QueryGroup {
  if (group.id === id) return change(group);
  return {
    ...group,
    rules: group.rules.map((item) => (isGroup(item) ? changeGroup(item, id, change) : item)),
  };
}

let made = 0;
function newId() {
  made += 1;
  return `q-${Date.now().toString(36)}-${made}`;
}

type Tools = {
  fields: QueryField[];
  disabled: boolean;
  maxDepth: number;
  change: (groupId: string, change: (group: QueryGroup) => QueryGroup) => void;
  /** Moves the focus to part of a rule or group once it's there. */
  focus: (id: string, part: string) => void;
};

type QueryBuilderProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  fields: QueryField[];
  value?: QueryGroup;
  defaultValue?: QueryGroup;
  onValueChange?: (query: QueryGroup) => void;
  /** How many groups can sit inside each other, the outer one included. Default 3. */
  maxDepth?: number;
  disabled?: boolean;
  /** Names it for screen readers. Default "Query". */
  label?: string;
};

const start: QueryGroup = { id: "root", match: "all", rules: [] };

function QueryBuilder({
  fields,
  value: valueProp,
  defaultValue = start,
  onValueChange,
  maxDepth = 3,
  disabled = false,
  label = "Query",
  className,
  ...props
}: QueryBuilderProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultValue);
  const query = valueProp ?? uncontrolled;
  const latest = React.useRef(query);
  latest.current = query;
  const root = React.useRef<HTMLDivElement>(null);

  const tools: Tools = {
    fields,
    disabled,
    maxDepth,
    change: (groupId, change) => {
      const next = changeGroup(latest.current, groupId, change);
      latest.current = next;
      if (valueProp === undefined) setUncontrolled(next);
      onValueChange?.(next);
    },
    focus: (id, part) =>
      requestAnimationFrame(() =>
        root.current
          ?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"] [data-part="${part}"]`)
          ?.focus(),
      ),
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out the same way everywhere
    <div
      ref={root}
      role="group"
      aria-label={label}
      data-slot="query-builder"
      className={cn("w-full min-w-0", className)}
      {...props}
    >
      <GroupBox group={query} depth={1} tools={tools} />
    </div>
  );
}

function Cross() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      className="size-4"
    >
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  );
}

const removeButton =
  "grid size-8 shrink-0 cursor-pointer place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50";

function GroupBox({
  group,
  depth,
  tools,
  onRemove,
}: {
  group: QueryGroup;
  depth: number;
  tools: Tools;
  onRemove?: () => void;
}) {
  const reduced = useReducedMotionConfig();
  const name = React.useId();
  const { fields, disabled, change, focus } = tools;

  const add = (item: QueryRule | QueryGroup) => {
    change(group.id, (now) => ({ ...now, rules: [...now.rules, item] }));
    const rule = isGroup(item) ? item.rules[0] : item;
    if (rule) focus(rule.id, "field");
  };
  const newRule = (): QueryRule[] => {
    const field = fields[0];
    return field
      ? [{ id: newId(), field: field.id, operator: operators[field.type][0]?.value ?? "is" }]
      : [];
  };
  const remove = (id: string) => {
    const index = group.rules.findIndex((item) => item.id === id);
    const next = group.rules[index + 1] ?? group.rules[index - 1];
    change(group.id, (now) => ({ ...now, rules: now.rules.filter((item) => item.id !== id) }));
    // Its button went with it, so the focus goes to the one that took its place.
    if (next) focus(next.id, "remove");
    else focus(group.id, "add");
  };

  return (
    <div
      data-item={group.id}
      data-slot="query-group"
      className={cn(
        "grid min-w-0 gap-3",
        depth > 1 && "rounded-lg border bg-muted/40 p-3",
        depth > 1 && depth % 2 === 1 && "bg-background",
      )}
    >
      <div className="flex min-h-8 items-center gap-2 text-sm">
        <fieldset disabled={disabled} className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <legend className="sr-only">How many rules have to fit</legend>
          <span aria-hidden="true">Match</span>
          <span className="inline-flex rounded-md bg-muted p-0.5 ring-1 ring-border">
            {(["all", "any"] as const).map((match) => (
              <label
                key={match}
                className={cn(
                  "relative cursor-pointer rounded-sm px-2.5 py-0.5 font-medium transition-colors has-disabled:cursor-not-allowed has-focus-visible:ring-2 has-focus-visible:ring-ring",
                  group.match === match
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {group.match === match && (
                  <motion.span
                    layoutId={`${name}-match`}
                    aria-hidden="true"
                    transition={reduced ? { duration: 0 } : spring.snappy}
                    className="absolute inset-0 rounded-sm bg-surface shadow-sm"
                  />
                )}
                <input
                  type="radio"
                  name={`${name}-match`}
                  value={match}
                  checked={group.match === match}
                  onChange={() => change(group.id, (now) => ({ ...now, match }))}
                  className="sr-only"
                />
                <span className="relative">{match}</span>
              </label>
            ))}
          </span>
          <span aria-hidden="true">of these</span>
        </fieldset>
        {onRemove && (
          <button
            type="button"
            data-part="remove"
            aria-label="Remove group"
            disabled={disabled}
            onClick={onRemove}
            className={cn(removeButton, "ml-auto")}
          >
            <Cross />
          </button>
        )}
      </div>

      {group.rules.length > 0 && (
        <ul className="relative grid min-w-0 gap-2 border-l-2 pl-3 sm:pl-4">
          <AnimatePresence initial={false} mode="popLayout">
            {group.rules.map((item, index) => (
              <motion.li
                key={item.id}
                layout={reduced ? false : "position"}
                initial={{ opacity: 0, y: reduced ? 0 : -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: duration.fast, ease: ease.smooth } }}
                transition={spring.smooth}
                className="min-w-0"
              >
                {isGroup(item) ? (
                  <GroupBox
                    group={item}
                    depth={depth + 1}
                    tools={tools}
                    onRemove={() => remove(item.id)}
                  />
                ) : (
                  <RuleRow
                    rule={item}
                    position={index + 1}
                    tools={tools}
                    onRemove={() => remove(item.id)}
                    onChange={(next) =>
                      change(group.id, (now) => ({
                        ...now,
                        rules: now.rules.map((each) => (each.id === item.id ? next : each)),
                      }))
                    }
                  />
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="outline"
          data-part="add"
          disabled={disabled || fields.length === 0}
          onClick={() => newRule().forEach(add)}
        >
          Add rule
        </Button>
        {depth < tools.maxDepth && (
          <Button
            size="sm"
            variant="ghost"
            disabled={disabled || fields.length === 0}
            onClick={() =>
              add({
                id: newId(),
                // The opposite of this one, as a group asking the same would change nothing.
                match: group.match === "all" ? "any" : "all",
                rules: newRule(),
              })
            }
          >
            Add group
          </Button>
        )}
      </div>
    </div>
  );
}

function RuleRow({
  rule,
  position,
  tools: { fields, disabled },
  onChange,
  onRemove,
}: {
  rule: QueryRule;
  position: number;
  tools: Tools;
  onChange: (rule: QueryRule) => void;
  onRemove: () => void;
}) {
  const field = fields.find(({ id }) => id === rule.field);
  const info = field && infoOf(field, rule.operator);
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset can't be laid out the same way everywhere
    <div
      role="group"
      aria-label={`Rule ${position}`}
      data-item={rule.id}
      data-slot="query-rule"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex"
    >
      <Select
        value={field ? rule.field : ""}
        disabled={disabled}
        onValueChange={(id) => {
          const next = fields.find((each) => each.id === id);
          if (!next) return;
          // The same comparison if the new field has it, but never the old value.
          const same = infoOf(next, rule.operator);
          onChange({
            id: rule.id,
            field: id,
            operator: same ? rule.operator : (operators[next.type][0]?.value ?? "is"),
          });
        }}
      >
        <SelectTrigger size="sm" data-part="field" aria-label="Field" className="sm:w-36">
          <SelectValue placeholder="Choose a field" />
        </SelectTrigger>
        <SelectContent>
          {fields.map(({ id, label }) => (
            <SelectItem key={id} value={id}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {field && info && (
        <div className="col-span-2 row-start-2 flex min-w-0 flex-wrap items-center gap-2 sm:flex-1 sm:flex-nowrap">
          <Select
            value={rule.operator}
            disabled={disabled}
            onValueChange={(next) => {
              const operator = next as QueryOperator;
              const { value: _, ...rest } = rule;
              const keeps = infoOf(field, operator)?.takes === info.takes;
              onChange(keeps ? { ...rule, operator } : { ...rest, operator });
            }}
          >
            <SelectTrigger size="sm" aria-label="Comparison" className="w-36 shrink-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {operators[field.type].map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <ValueInput
            field={field}
            takes={info.takes}
            rule={rule}
            disabled={disabled}
            onChange={onChange}
          />
        </div>
      )}
      <button
        type="button"
        data-part="remove"
        aria-label={`Remove rule ${position}`}
        disabled={disabled}
        onClick={onRemove}
        className={cn(removeButton, "col-start-2 row-start-1 ml-auto")}
      >
        <Cross />
      </button>
    </div>
  );
}

function ValueInput({
  field,
  takes,
  rule,
  disabled,
  onChange,
}: {
  field: QueryField;
  takes: OperatorInfo["takes"];
  rule: QueryRule;
  disabled: boolean;
  onChange: (rule: QueryRule) => void;
}) {
  if (takes === "none") return null;

  if (field.type === "select") {
    const chosen = Array.isArray(rule.value) ? rule.value.map(String) : [];
    const names = field.options.filter(({ value }) => chosen.includes(value));
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            disabled={disabled}
            aria-label={`Value: ${names.map(({ label }) => label).join(", ") || "none chosen"}`}
            className={cn(
              selectTriggerVariants({ size: "sm" }),
              "flex-1",
              names.length === 0 && "text-muted-foreground",
            )}
          >
            <span>{names.map(({ label }) => label).join(", ") || "Choose"}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.75}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4 shrink-0 text-muted-foreground [transition:rotate_var(--duration-slow)_var(--ease-spring)] group-data-[state=open]/select:rotate-180"
            >
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          {field.options.map(({ value, label }) => (
            <DropdownMenuCheckboxItem
              key={value}
              checked={chosen.includes(value)}
              // Stays open, to choose several.
              onSelect={(event) => event.preventDefault()}
              onCheckedChange={(checked) =>
                onChange({
                  ...rule,
                  value: field.options
                    .map((option) => option.value)
                    .filter((each) => (each === value ? checked : chosen.includes(each))),
                })
              }
            >
              {label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const ends = takes === "two" ? (Array.isArray(rule.value) ? rule.value : [null, null]) : null;
  const box = (value: unknown, label: string, set: (value: string | number | null) => void) => (
    <Input
      size="sm"
      aria-label={label}
      disabled={disabled}
      type={field.type === "number" || field.type === "date" ? field.type : "text"}
      step={field.type === "number" ? "any" : undefined}
      value={given(value) ? String(value) : ""}
      onChange={(event) => {
        const text = event.target.value;
        set(text === "" ? null : field.type === "number" ? Number(text) : text);
      }}
    />
  );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground">
      {ends ? (
        <>
          {box(ends[0], "From", (value) => onChange({ ...rule, value: [value, ends[1] ?? null] }))}
          and
          {box(ends[1], "To", (value) => onChange({ ...rule, value: [ends[0] ?? null, value] }))}
        </>
      ) : (
        box(rule.value, "Value", (value) => onChange({ ...rule, value }))
      )}
      {field.type === "number" && field.unit}
    </div>
  );
}

export {
  describeQuery,
  matchesQuery,
  QueryBuilder,
  type QueryBuilderProps,
  type QueryField,
  type QueryGroup,
  type QueryOperator,
  type QueryRule,
};
