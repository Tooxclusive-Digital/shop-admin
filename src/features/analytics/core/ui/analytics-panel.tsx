import type * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * A chart or list on the Analytics page: a heading, an optional figure
 * of context, and an optional "View all" link, over its content. Open
 * rather than boxed: a thin rule above it marks where it starts, so a
 * section of six of these reads as one page rather than six cards.
 */
export function AnalyticsPanel({
  title,
  description,
  action,
  control,
  className,
  children,
}: {
  title: string;
  /** Only for a fact worth reading ("₦845K owed to you"), not a caption. */
  description?: React.ReactNode;
  action?: { label?: string; href: React.ComponentProps<typeof Link>["href"] };
  /** A switch at the end of the heading. */
  control?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={cn("flex min-w-0 flex-col border-t pt-4", className)}>
      <header className="mb-4 flex min-h-8 items-center justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-[14px] text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {control}
        {action && (
          <Link
            href={action.href}
            className="shrink-0 rounded text-[14px] font-medium text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {action.label ?? "View all"}
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

/** A panel's "nothing here yet": the same outlined icon tile as the
 * app's EmptyState, a size smaller to suit a panel, over one line. */
export function PanelEmpty({
  icon,
  children,
}: {
  /** What's missing: a bag for orders, a globe for traffic. */
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center gap-3 py-10 text-center text-sm text-muted-foreground">
      <span
        aria-hidden
        className="flex size-10 items-center justify-center rounded-xl border bg-card shadow-xs [&_svg]:size-5"
      >
        {icon}
      </span>
      {children}
    </div>
  );
}
