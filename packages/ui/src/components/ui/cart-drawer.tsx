"use client";

import { AnimatePresence, motion, useReducedMotionConfig } from "motion/react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { NumberTicker } from "@/components/ui/number-ticker";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * The shopping cart, in a panel from the side.
 *
 *   <CartDrawer
 *     currency="EUR"
 *     items={items}
 *     onQuantityChange={(id, quantity) => setQuantity(id, quantity)}
 *     onRemove={(id) => remove(id)}
 *     onRestore={(item, index) => putBack(item, index)}
 *     onCheckout={startCheckout}
 *   >
 *     <CartButton count={count} />
 *   </CartDrawer>
 *
 * The items are yours: it tells you what changed, and draws what you give it. The child opens
 * it, or use `open` and `onOpenChange`, for instance to open it when something is added.
 * <CartButton> is a round button whose count pops as it goes up.
 *
 * At one, the minus turns into a bin. With `onRestore`, removing something offers to undo it.
 * `freeDeliveryFrom` adds a bar that fills as the total gets there. Return a promise from
 * `onCheckout`, and the button waits for it, or asks them to try again if it fails.
 */

type CartItem = {
  id: string;
  name: string;
  /** For one. */
  price: number;
  quantity: number;
  /** Such as the size or the colour. */
  detail?: string;
  /** Something square, such as an `<img>`. */
  image?: React.ReactNode;
  /** The product's page. */
  href?: string;
  /** The most they can have, such as what's in stock. */
  max?: number;
};

type CartLine = {
  label: string;
  /** Negative for a discount. Words, such as "Worked out next", aren't added up. */
  amount: number | string;
};

const icons = {
  bag: "M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4ZM3 6h18M16 10a4 4 0 0 1-8 0",
  minus: "M5 12h14",
  plus: "M5 12h14M12 5v14",
  cross: "M18 6 6 18M6 6l12 12",
  bin: "M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3",
};

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-4", className)}
    >
      <path d={d} />
    </svg>
  );
}

/** Adding up in floating point leaves crumbs, so this goes to the nearest cent. */
const round = (amount: number) => Math.round(amount * 100) / 100;

type QuantityProps = {
  item: CartItem;
  onChange: (quantity: number) => void;
  onRemove: () => void;
};

function Quantity({ item, onChange, onRemove }: QuantityProps) {
  const reduced = useReducedMotionConfig();
  const { name, quantity, max = Number.POSITIVE_INFINITY } = item;
  const [[shown, up], setShown] = React.useState([quantity, true]);
  if (shown !== quantity) setShown([quantity, quantity > shown]);
  const last = quantity <= 1;
  const button =
    "flex size-8 cursor-pointer items-center justify-center rounded-full outline-none [transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)] hover:bg-accent active:scale-85 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-disabled:hover:bg-transparent";
  return (
    <fieldset className="flex w-fit items-center rounded-full border">
      <legend className="sr-only">How many of {name}</legend>
      <button
        type="button"
        data-slot="cart-less"
        aria-label={last ? `Remove ${name}` : "One less"}
        onClick={() => (last ? onRemove() : onChange(quantity - 1))}
        className={button}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={last ? "bin" : "minus"}
            initial={{ opacity: 0, scale: reduced ? 1 : 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reduced ? 1 : 0.4 }}
            transition={spring.snappy}
          >
            <Icon d={last ? icons.bin : icons.minus} className="size-3.5" />
          </motion.span>
        </AnimatePresence>
      </button>
      <output className="relative grid w-7 overflow-hidden text-center text-sm font-medium tabular-nums [&>*]:col-start-1 [&>*]:row-start-1">
        <AnimatePresence initial={false} custom={up}>
          <motion.span
            key={quantity}
            custom={up}
            variants={{
              enter: (rising: boolean) => ({
                y: reduced ? 0 : rising ? "80%" : "-80%",
                opacity: 0,
              }),
              rest: { y: 0, opacity: 1 },
              leave: (rising: boolean) => ({
                y: reduced ? 0 : rising ? "-80%" : "80%",
                opacity: 0,
              }),
            }}
            initial="enter"
            animate="rest"
            exit="leave"
            transition={{ duration: duration.base, ease: ease.smooth }}
          >
            {quantity}
          </motion.span>
        </AnimatePresence>
      </output>
      <button
        type="button"
        aria-label="One more"
        // Still reachable at the most there is, or the focus would fall off it.
        aria-disabled={quantity >= max || undefined}
        onClick={() => quantity < max && onChange(quantity + 1)}
        className={button}
      >
        <Icon d={icons.plus} className="size-3.5" />
      </button>
    </fieldset>
  );
}

type CartDrawerProps = {
  items: CartItem[];
  /** Such as "EUR" or "USD". */
  currency: string;
  /** How to write the prices. Default "en". */
  locale?: string;
  onQuantityChange: (id: string, quantity: number) => void;
  onRemove: (id: string) => void;
  /** Offers to undo a removal. Put the item back where it was. */
  onRestore?: (item: CartItem, index: number) => void;
  onCheckout?: () => unknown;
  /** Lines between the items and the total, such as delivery or a discount. */
  lines?: CartLine[];
  /** What the items have to come to for free delivery. */
  freeDeliveryFrom?: number;
  /** Below the checkout button. */
  note?: React.ReactNode;
  /** Shown when there's nothing in it. */
  empty?: React.ReactNode;
  /** Default "Your cart". */
  title?: string;
  /** What opens it. */
  children?: React.ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Classes for the panel. */
  className?: string;
};

function CartDrawer({
  items,
  currency,
  locale = "en",
  onQuantityChange,
  onRemove,
  onRestore,
  onCheckout,
  lines = [],
  freeDeliveryFrom,
  note,
  empty = "There's nothing in here yet.",
  title = "Your cart",
  children,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  className,
}: CartDrawerProps) {
  const reduced = useReducedMotionConfig();
  const [uncontrolled, setUncontrolled] = React.useState(defaultOpen);
  const open = openProp ?? uncontrolled;
  const [removed, setRemoved] = React.useState<{ item: CartItem; index: number } | null>(null);
  const [leaving, setLeaving] = React.useState<"no" | "yes" | "failed">("no");
  const list = React.useRef<HTMLDivElement>(null);

  const format = React.useMemo<Intl.NumberFormatOptions>(
    () => ({ style: "currency", currency }),
    [currency],
  );
  const write = (amount: number) => new Intl.NumberFormat(locale, format).format(amount);

  const count = items.reduce((sum, { quantity }) => sum + quantity, 0);
  const subtotal = round(items.reduce((sum, { price, quantity }) => sum + price * quantity, 0));
  const total = round(
    lines.reduce((sum, { amount }) => sum + (typeof amount === "number" ? amount : 0), subtotal),
  );
  const missing = freeDeliveryFrom === undefined ? 0 : round(freeDeliveryFrom - subtotal);

  const setOpen = (next: boolean) => {
    setUncontrolled(next);
    onOpenChange?.(next);
    if (!next) setRemoved(null);
  };

  const remove = (item: CartItem, index: number) => {
    // The row is about to go, so the focus moves to the next one, or the one before.
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-slot=cart-less]") ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (at >= 0) (rows[at + 1] ?? rows[at - 1] ?? list.current)?.focus();
    setRemoved({ item, index });
    onRemove(item.id);
  };

  const checkout = async () => {
    setLeaving("yes");
    try {
      await onCheckout?.();
      setLeaving("no");
    } catch {
      setLeaving("failed");
    }
  };

  const fold = {
    initial: { height: 0, opacity: 0 },
    animate: { height: "auto", opacity: 1 },
    exit: { height: 0, opacity: 0 },
    transition: { duration: duration.slow, ease: ease.smooth },
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      {children && <SheetTrigger asChild>{children}</SheetTrigger>}
      <SheetContent className={className}>
        <SheetHeader className="relative pr-14">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            {count === 1 ? "1 item" : `${count.toLocaleString(locale)} items`}
          </SheetDescription>
          <SheetClose
            aria-label="Close"
            className="absolute top-4 right-4 flex size-9 cursor-pointer items-center justify-center rounded-full text-muted-foreground outline-none transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Icon d={icons.cross} />
          </SheetClose>
        </SheetHeader>
        {freeDeliveryFrom !== undefined && items.length > 0 && (
          <div data-slot="cart-delivery" className="grid gap-2 border-b px-5 pb-4 text-sm">
            <p>
              {missing > 0 ? (
                <>
                  <span className="font-medium">{write(missing)}</span> away from free delivery
                </>
              ) : (
                <span className="font-medium text-emerald-700 dark:text-emerald-300">
                  You get free delivery
                </span>
              )}
            </p>
            <Progress
              size="sm"
              aria-label="Progress to free delivery"
              value={Math.min(subtotal, freeDeliveryFrom)}
              max={freeDeliveryFrom}
              indicatorClassName={cn(
                "transition-colors duration-(--duration-slow)",
                missing <= 0 && "bg-emerald-500",
              )}
            />
          </div>
        )}
        <SheetBody>
          <div ref={list} tabIndex={-1} data-slot="cart-items" className="-mx-1 outline-none">
            <ul aria-label={title}>
              <AnimatePresence initial={false}>
                {items.map((item, index) => {
                  const { id, name, price, quantity, detail, image, href } = item;
                  return (
                    <motion.li
                      key={id}
                      data-slot="cart-item"
                      {...fold}
                      exit={{ height: 0, opacity: 0, x: reduced ? 0 : 60 }}
                      className="overflow-hidden"
                    >
                      <div className="flex gap-4 px-1 pt-1 pb-5">
                        {image && (
                          <div
                            aria-hidden="true"
                            className="size-18 shrink-0 overflow-hidden rounded-lg bg-muted [&>*]:size-full [&>img]:object-cover"
                          >
                            {image}
                          </div>
                        )}
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              {href ? (
                                <a
                                  href={href}
                                  className="rounded-sm font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                  {name}
                                </a>
                              ) : (
                                <p className="font-medium">{name}</p>
                              )}
                              {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
                            </div>
                            <NumberTicker
                              value={round(price * quantity)}
                              format={format}
                              locale={locale}
                              className="shrink-0 text-sm font-medium"
                            />
                          </div>
                          <div className="mt-auto flex items-center gap-3">
                            <Quantity
                              item={item}
                              onChange={(next) => {
                                setRemoved(null);
                                onQuantityChange(id, next);
                              }}
                              onRemove={() => remove(item, index)}
                            />
                            {quantity > 1 && (
                              <span className="text-xs text-muted-foreground">
                                {write(price)} each
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            <AnimatePresence initial={false}>
              {items.length === 0 && (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: reduced ? 0 : 12 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { ...spring.smooth, delay: duration.base },
                  }}
                  exit={{ opacity: 0, transition: { duration: 0 } }}
                  className="grid justify-items-center gap-3 py-12 text-center text-sm text-muted-foreground"
                >
                  <span className="rounded-full bg-muted p-4">
                    <Icon d={icons.bag} className="size-7" />
                  </span>
                  {empty}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </SheetBody>
        {/* Always there, so screen readers notice when it fills. */}
        <div role="status" className="px-5">
          <AnimatePresence initial={false}>
            {removed && onRestore && (
              <motion.div key={removed.item.id} {...fold} className="overflow-hidden">
                <div className="flex items-center justify-between gap-3 pb-3 text-sm">
                  <span className="min-w-0 truncate">Removed {removed.item.name}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onRestore(removed.item, removed.index);
                      setRemoved(null);
                      list.current?.focus();
                    }}
                  >
                    Undo
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {items.length > 0 && (
          <SheetFooter className="grid gap-4 border-t pt-4">
            <dl className="grid gap-2 text-sm">
              {lines.length > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <dt>Items</dt>
                  <dd className="tabular-nums">{write(subtotal)}</dd>
                </div>
              )}
              {lines.map(({ label, amount }) => (
                <div key={label} className="flex justify-between text-muted-foreground">
                  <dt>{label}</dt>
                  <dd className="tabular-nums">
                    {typeof amount === "number" ? write(amount) : amount}
                  </dd>
                </div>
              ))}
              <div className="flex items-baseline justify-between text-base font-semibold">
                <dt>Total</dt>
                <dd>
                  <NumberTicker value={total} format={format} locale={locale} />
                </dd>
              </div>
            </dl>
            {onCheckout && (
              <Button
                size="lg"
                className="w-full"
                loading={leaving === "yes"}
                onClick={() => void checkout()}
              >
                Check out
              </Button>
            )}
            {leaving === "failed" && (
              <p role="alert" className="text-center text-sm text-destructive">
                Checking out didn't work. Try again.
              </p>
            )}
            {note && <p className="text-center text-xs text-muted-foreground">{note}</p>}
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

type CartButtonProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** How many items are in the cart. */
  count: number;
  /** In place of the bag. */
  icon?: React.ReactNode;
};

/** Opens the cart. Its count pops when something is added. */
function CartButton({ count, icon, className, ...props }: CartButtonProps) {
  const reduced = useReducedMotionConfig();
  return (
    <button
      type="button"
      data-slot="cart-button"
      aria-label={`Cart, ${count === 1 ? "1 item" : `${count} items`}`}
      className={cn(
        "relative inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border bg-surface text-surface-foreground outline-none [&_svg]:size-5",
        "[transition:scale_var(--duration-slow)_var(--ease-spring),background-color_var(--duration-fast)] hover:bg-accent active:scale-92 motion-reduce:active:scale-100 focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      {icon ?? <Icon d={icons.bag} />}
      <AnimatePresence initial={false} mode="popLayout">
        {count > 0 && (
          <motion.span
            key={count}
            aria-hidden="true"
            initial={{ scale: reduced ? 1 : 0.3, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            transition={spring.bouncy}
            className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-medium text-primary-foreground tabular-nums"
          >
            {count > 99 ? "99+" : count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

export {
  CartButton,
  type CartButtonProps,
  CartDrawer,
  type CartDrawerProps,
  type CartItem,
  type CartLine,
};
