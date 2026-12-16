"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A person's picture, with their initials while it loads or when there isn't one.
 *
 *   <Avatar status="online">
 *     <AvatarImage src="/ada.jpg" alt="" />
 *     <AvatarFallback name="Ada Lovelace" />
 *   </Avatar>
 *
 * The image fades in once it has loaded. A fallback given a `name` shows its initials on a
 * colour picked from the name, so the same person always gets the same colour.
 */

const avatarVariants = cva("relative inline-flex shrink-0 select-none rounded-full align-middle", {
  variants: {
    size: {
      xs: "size-6 text-[0.625rem]",
      sm: "size-8 text-xs",
      md: "size-10 text-sm",
      lg: "size-12 text-base",
      xl: "size-16 text-lg",
    },
  },
  defaultVariants: { size: "md" },
});

type AvatarSize = NonNullable<VariantProps<typeof avatarVariants>["size"]>;

// Undefined (not null) when there's no group: cva only falls back to the default size for
// undefined, and null would leave the avatar with no size at all.
const AvatarSizeContext = React.createContext<AvatarSize | undefined>(undefined);

const statusColors = {
  online: "bg-[oklch(0.72_0.17_150)]",
  away: "bg-[oklch(0.8_0.15_80)]",
  busy: "bg-destructive",
  offline: "bg-muted-foreground",
} as const;

type AvatarProps = React.ComponentProps<typeof AvatarPrimitive.Root> &
  VariantProps<typeof avatarVariants> & {
    /** A presence dot in the corner. "online" pulses gently. */
    status?: keyof typeof statusColors;
  };

function Avatar({ className, size, status, children, ...props }: AvatarProps) {
  const groupSize = React.useContext(AvatarSizeContext);
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      className={cn(avatarVariants({ size: size ?? groupSize }), className)}
      {...props}
    >
      {children}
      {status && (
        <span
          role="img"
          aria-label={status}
          className="absolute right-0 bottom-0 flex size-[28%] min-h-2 min-w-2 rounded-full ring-2 ring-background"
        >
          {status === "online" && (
            <span
              className={cn(
                "absolute inset-0 animate-ping rounded-full opacity-50 [animation-duration:2s] motion-reduce:hidden",
                statusColors.online,
              )}
            />
          )}
          <span className={cn("relative size-full rounded-full", statusColors[status])} />
        </span>
      )}
    </AvatarPrimitive.Root>
  );
}

function AvatarImage({ className, ...props }: React.ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover",
        // Radix mounts the image once it has loaded, so it fades in from there.
        "transition-opacity duration-(--duration-slow) ease-(--ease-smooth) starting:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

/** "Ada Lovelace" → "AL", "plato" → "P". */
function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "";
  const last = words.length > 1 ? (words[words.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** A stable hue (0–359) for a name. */
function hueOf(name: string) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) % 360;
  return hash;
}

type AvatarFallbackProps = React.ComponentProps<typeof AvatarPrimitive.Fallback> & {
  /** Shows the name's initials on a colour of its own. Ignored when children are given. */
  name?: string;
};

function AvatarFallback({ className, name, children, style, ...props }: AvatarFallbackProps) {
  const named = name != null && children == null;
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      aria-label={named ? name : undefined}
      role={named ? "img" : undefined}
      style={named ? ({ "--avatar-hue": hueOf(name), ...style } as React.CSSProperties) : style}
      className={cn(
        "flex size-full items-center justify-center rounded-full font-medium",
        named
          ? "bg-[oklch(0.9_0.06_var(--avatar-hue))] text-[oklch(0.38_0.11_var(--avatar-hue))] dark:bg-[oklch(0.36_0.08_var(--avatar-hue))] dark:text-[oklch(0.9_0.06_var(--avatar-hue))]"
          : "bg-muted text-muted-foreground",
        className,
      )}
      {...props}
    >
      {named ? <span aria-hidden="true">{initialsOf(name)}</span> : children}
    </AvatarPrimitive.Fallback>
  );
}

type AvatarGroupProps = React.ComponentProps<"div"> & {
  /** Show at most this many, then a "+N" avatar for the rest. */
  max?: number;
  /** Size for every avatar in the group. */
  size?: AvatarSize;
};

/** Overlapping avatars that spread apart on hover. */
// How far each avatar tucks under the one before it, and the gap when the group spreads out.
const groupSpacing: Record<AvatarSize, string> = {
  xs: "[--overlap:--spacing(1.5)] [--spread:--spacing(0.5)]",
  sm: "[--overlap:--spacing(2)] [--spread:--spacing(1)]",
  md: "[--overlap:--spacing(2.5)] [--spread:--spacing(1)]",
  lg: "[--overlap:--spacing(3)] [--spread:--spacing(1.5)]",
  xl: "[--overlap:--spacing(4)] [--spread:--spacing(2)]",
};

function AvatarGroup({ className, max, size = "md", children, ...props }: AvatarGroupProps) {
  const items = React.Children.toArray(children);
  const shown = max != null ? items.slice(0, max) : items;
  const hidden = items.length - shown.length;

  const item = cn(
    "relative rounded-full ring-2 ring-background",
    "[transition:margin_var(--duration-slow)_var(--ease-spring),translate_var(--duration-slow)_var(--ease-spring)]",
    "-ml-(--overlap) first:ml-0 group-hover/avatars:ml-(--spread) group-hover/avatars:first:ml-0",
    "hover:z-10 hover:-translate-y-0.5",
  );

  return (
    <AvatarSizeContext.Provider value={size}>
      <div
        data-slot="avatar-group"
        className={cn("group/avatars flex items-center", groupSpacing[size], className)}
        {...props}
      >
        {shown.map((child, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: avatars are positional here
          <div key={index} className={item}>
            {child}
          </div>
        ))}
        {hidden > 0 && (
          <div className={item}>
            <Avatar role="img" aria-label={`${hidden} more`}>
              <AvatarFallback aria-hidden="true">+{hidden}</AvatarFallback>
            </Avatar>
          </div>
        )}
      </div>
    </AvatarSizeContext.Provider>
  );
}

export {
  Avatar,
  AvatarFallback,
  type AvatarFallbackProps,
  AvatarGroup,
  type AvatarGroupProps,
  AvatarImage,
  type AvatarProps,
  avatarVariants,
};
