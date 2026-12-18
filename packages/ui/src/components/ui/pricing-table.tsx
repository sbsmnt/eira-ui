"use client";

import { LayoutGroup, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { NumberTicker } from "@/components/ui/number-ticker";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Plans side by side, with a switch between paying monthly and yearly.
 *
 *   <PricingTable
 *     currency="EUR"
 *     plans={[
 *       { id: "free", name: "Free", price: 0, features: ["1 project"] },
 *       { id: "team", name: "Team", price: { monthly: 12, yearly: 120 }, highlighted: true,
 *         badge: "Most popular", features: ["Unlimited projects", "Shared calendar"] },
 *     ]}
 *     onSelect={(plan, period) => checkout(plan.id, period)}
 *   />
 *
 * A plan's `yearly` price is for the whole year. It's shown per month, with what the year
 * comes to below, and the switch says how much paying yearly saves. The switch only appears
 * when a plan has both prices, and the prices roll as it changes. Use `price: "Let's talk"`
 * when there's no number to give, and `currentPlan` to mark the one they're on.
 *
 * For every detail, put a <PricingComparison> below it: a table with a tick, a cross or a few
 * words for each plan.
 */

type PricingPeriod = "monthly" | "yearly";

type PricingFeature =
  | string
  | {
      label: string;
      /** False crosses it out, for what a plan doesn't have. Default true. */
      included?: boolean;
    };

type PricingPlan = {
  id: string;
  name: string;
  description?: string;
  /** Per month, both prices, or words in place of one. `yearly` is for the whole year. */
  price: number | { monthly: number; yearly: number } | string;
  features?: PricingFeature[];
  /** Stands out from the rest. */
  highlighted?: boolean;
  /** A few words above the name, such as "Most popular". */
  badge?: string;
  /** What the button says. Default "Choose" and the name. */
  action?: string;
  /** Makes the button a link. */
  href?: string;
};

function Tick({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4 shrink-0 text-primary", className)}
    >
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function Dash({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      className={cn("size-4 shrink-0 text-muted-foreground/60", className)}
    >
      <path d="M7 12h10" />
    </svg>
  );
}

const hasBoth = (price: PricingPlan["price"]) => typeof price === "object";

/** What paying yearly saves, such as "Save 16%", or "Save up to 16%" when plans differ. */
function savingOf(plans: PricingPlan[]) {
  const savings = plans.flatMap(({ price }) =>
    typeof price === "object" && price.monthly > 0
      ? // Rounded down, so it never promises more than it gives.
        [Math.floor((1 - price.yearly / (price.monthly * 12)) * 100 + 1e-9)]
      : [],
  );
  const best = Math.max(0, ...savings);
  if (best === 0) return null;
  return savings.every((saving) => saving === best) ? `Save ${best}%` : `Save up to ${best}%`;
}

type PeriodSwitchProps = {
  period: PricingPeriod;
  onChange: (period: PricingPeriod) => void;
  saving: string | null;
};

function PeriodSwitch({ period, onChange, saving }: PeriodSwitchProps) {
  const id = React.useId();
  const reduced = useReducedMotionConfig();
  return (
    <LayoutGroup id={id}>
      <fieldset
        data-slot="pricing-period"
        className="mx-auto flex w-fit rounded-full border bg-muted p-1 text-sm font-medium"
      >
        <legend className="sr-only">How often to pay</legend>
        {(["monthly", "yearly"] as const).map((each) => (
          <label
            key={each}
            className={cn(
              "relative flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 transition-colors duration-(--duration-fast) select-none has-focus-visible:ring-2 has-focus-visible:ring-ring",
              period === each ? "text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              name={`${id}-period`}
              checked={period === each}
              onChange={() => onChange(each)}
              className="sr-only"
            />
            {period === each && (
              <motion.span
                layoutId="period"
                transition={reduced ? { duration: 0 } : spring.snappy}
                className="absolute inset-0 rounded-full border bg-surface shadow-sm"
              />
            )}
            <span className="relative">{each === "monthly" ? "Monthly" : "Yearly"}</span>
            {each === "yearly" && saving && (
              <span className="relative rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-700 dark:text-emerald-300">
                {saving}
              </span>
            )}
          </label>
        ))}
      </fieldset>
    </LayoutGroup>
  );
}

type PriceProps = {
  price: PricingPlan["price"];
  period: PricingPeriod;
  currency: string;
  locale: string;
};

function Price({ price, period, currency, locale }: PriceProps) {
  const monthly = typeof price === "object" ? price.monthly : price;
  const yearly = typeof price === "object" && period === "yearly" ? price.yearly : null;
  const shown = yearly === null ? monthly : yearly / 12;
  const cents = typeof shown === "number" && !Number.isInteger(Math.round(shown * 100) / 100);
  // Kept the same between renders, or the ticker would make a new formatter each time.
  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({
      style: "currency",
      currency,
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: cents ? 2 : 0,
    }),
    [currency, cents],
  );
  const write = (amount: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);

  return (
    <div className="grid content-start gap-1">
      {typeof shown === "string" ? (
        <p className="text-2xl leading-10 font-semibold tracking-tight">{shown}</p>
      ) : (
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <NumberTicker
            value={shown}
            format={format}
            locale={locale}
            className="text-4xl leading-10 font-semibold tracking-tight"
          />
          <span className="text-sm text-muted-foreground">
            <span aria-hidden="true">/ month</span>
            <span className="sr-only"> a month</span>
          </span>
        </p>
      )}
      {/* Always a line high, so the buttons don't jump when the period changes. */}
      <p className="min-h-5 text-sm text-muted-foreground">
        {yearly !== null && `${write(yearly)} billed yearly`}
        {yearly === null && hasBoth(price) && "Billed monthly"}
      </p>
    </div>
  );
}

type PricingTableProps = Omit<React.ComponentProps<"div">, "onSelect" | "children"> & {
  plans: PricingPlan[];
  /** Such as "EUR" or "USD". */
  currency: string;
  /** How to write the prices. Default "en". */
  locale?: string;
  period?: PricingPeriod;
  /** Default "monthly". */
  defaultPeriod?: PricingPeriod;
  onPeriodChange?: (period: PricingPeriod) => void;
  /** Called by the button of a plan without an `href`. */
  onSelect?: (plan: PricingPlan, period: PricingPeriod) => void;
  /** The id of the plan they have now. */
  currentPlan?: string;
};

function PricingTable({
  plans,
  currency,
  locale = "en",
  period: periodProp,
  defaultPeriod = "monthly",
  onPeriodChange,
  onSelect,
  currentPlan,
  className,
  ...props
}: PricingTableProps) {
  const [uncontrolled, setUncontrolled] = React.useState(defaultPeriod);
  const period = periodProp ?? uncontrolled;
  const badges = plans.some(({ badge }) => badge);

  return (
    <div
      data-slot="pricing-table"
      data-period={period}
      className={cn("grid w-full grid-cols-[minmax(0,1fr)] gap-8", className)}
      {...props}
    >
      {plans.some(({ price }) => hasBoth(price)) && (
        <PeriodSwitch
          period={period}
          saving={savingOf(plans)}
          onChange={(next) => {
            setUncontrolled(next);
            onPeriodChange?.(next);
          }}
        />
      )}
      <ul
        className={cn(
          "grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-x-4 gap-y-0",
          badges && "pt-3",
        )}
      >
        {plans.map((plan) => {
          const { id, name, description, price, features = [], highlighted, badge, href } = plan;
          const current = id === currentPlan;
          const variant = highlighted ? "primary" : "outline";
          const label = plan.action ?? `Choose ${name}`;
          return (
            // Four shared rows, so prices and buttons line up whatever the text above them.
            <li
              key={id}
              data-slot="pricing-plan"
              data-highlighted={highlighted || undefined}
              className={cn(
                "relative row-span-4 mb-4 grid grid-rows-subgrid gap-y-5 rounded-2xl border bg-surface p-5 text-surface-foreground",
                highlighted && "border-primary shadow-lg ring-1 shadow-primary/10 ring-primary",
              )}
            >
              {badge && (
                <span className="absolute top-0 left-5 -translate-y-1/2 rounded-full bg-primary px-2.5 py-0.5 text-xs font-medium text-primary-foreground">
                  {badge}
                </span>
              )}
              <div className="grid content-start gap-1">
                <h3 className="font-semibold">{name}</h3>
                {description && (
                  <p className="text-sm text-pretty text-muted-foreground">{description}</p>
                )}
              </div>
              <Price price={price} period={period} currency={currency} locale={locale} />
              <div>
                {current ? (
                  <Button variant="outline" disabled className="w-full">
                    Your plan
                  </Button>
                ) : href ? (
                  <a href={href} className={cn(buttonVariants({ variant }), "w-full")}>
                    {label}
                  </a>
                ) : (
                  <Button
                    variant={variant}
                    className="w-full"
                    onClick={() => onSelect?.(plan, period)}
                  >
                    {label}
                  </Button>
                )}
              </div>
              <ul className="grid content-start gap-2.5 text-sm">
                {features.map((feature) => {
                  const text = typeof feature === "string" ? feature : feature.label;
                  const included = typeof feature === "string" || feature.included !== false;
                  return (
                    <li
                      key={text}
                      className={cn("flex gap-2.5", !included && "text-muted-foreground")}
                    >
                      {included ? <Tick className="mt-0.5" /> : <Dash className="mt-0.5" />}
                      <span>
                        {!included && <span className="sr-only">Not included: </span>}
                        {text}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type PricingComparisonGroup = {
  title: string;
  features: {
    label: string;
    description?: string;
    /** By plan id: whether it has it, or how much of it. */
    values: Record<string, boolean | string>;
  }[];
};

type PricingComparisonProps = Omit<React.ComponentProps<"div">, "children"> & {
  plans: Pick<PricingPlan, "id" | "name" | "highlighted">[];
  groups: PricingComparisonGroup[];
  /** Describes the table for screen readers. */
  label?: string;
};

/** Every feature against every plan. Where it's narrow, it scrolls and the names stay put. */
function PricingComparison({
  plans,
  groups,
  label = "Compare plans",
  className,
  ...props
}: PricingComparisonProps) {
  const cell = "border-b px-4 py-3";
  const names = "sticky left-0 z-10 bg-surface text-left";
  return (
    // biome-ignore lint/a11y/useSemanticElements: a named area, so people can scroll it by keyboard
    <div
      role="region"
      aria-label={label}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls where it's narrow
      tabIndex={0}
      data-slot="pricing-comparison"
      className={cn(
        "w-full overflow-x-auto rounded-2xl border bg-surface text-sm text-surface-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      <table className="w-full border-separate border-spacing-0 [&>tbody:last-child>tr:last-child>*]:border-b-0">
        <caption className="sr-only">{label}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(cell, names, "w-2/5 min-w-40")}>
              <span className="sr-only">Feature</span>
            </th>
            {plans.map(({ id, name, highlighted }) => (
              <th
                key={id}
                scope="col"
                className={cn(
                  cell,
                  "min-w-24 text-center font-semibold",
                  highlighted && "bg-primary/6 text-primary",
                )}
              >
                {name}
              </th>
            ))}
          </tr>
        </thead>
        {groups.map(({ title, features }) => (
          <tbody key={title}>
            <tr>
              <th
                scope="rowgroup"
                className={cn(cell, names, "pt-6 text-xs font-medium text-muted-foreground")}
              >
                {title}
              </th>
              {plans.map(({ id, highlighted }) => (
                <td key={id} className={cn(cell, highlighted && "bg-primary/6")} />
              ))}
            </tr>
            {features.map((feature) => (
              <tr key={feature.label}>
                <th scope="row" className={cn(cell, names, "font-medium")}>
                  {feature.label}
                  {feature.description && (
                    <span className="block text-xs font-normal text-muted-foreground">
                      {feature.description}
                    </span>
                  )}
                </th>
                {plans.map(({ id, highlighted }) => {
                  const value = feature.values[id] ?? false;
                  return (
                    <td key={id} className={cn(cell, "text-center", highlighted && "bg-primary/6")}>
                      {typeof value === "string" ? (
                        value
                      ) : (
                        <>
                          {value ? <Tick className="mx-auto" /> : <Dash className="mx-auto" />}
                          <span className="sr-only">{value ? "Included" : "Not included"}</span>
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

export {
  PricingComparison,
  type PricingComparisonGroup,
  type PricingComparisonProps,
  type PricingFeature,
  type PricingPeriod,
  type PricingPlan,
  PricingTable,
  type PricingTableProps,
};
