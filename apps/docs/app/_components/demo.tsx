import { cn } from "@eira/ui/lib/utils";

/** A titled card that frames one component demo on the docs site. */
export function Demo({
  title,
  description,
  className,
  wide = false,
  children,
}: {
  title: string;
  description: string;
  /** Classes for the content area; defaults to a wrapping row. */
  className?: string;
  /** Spans both columns when showcases lay demos out in two columns. */
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("rounded-xl border bg-surface p-6 shadow-xs", wide && "xl:col-span-2")}>
      <h3 className="font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className={cn("mt-6 flex flex-wrap items-center gap-3", className)}>{children}</div>
    </section>
  );
}
