import type * as React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The card every chart and list on the Analytics page sits in, so they
 * all share one header: a title, an optional line of context, and an
 * optional "View all" link on the right. They used to come in three
 * styles (grey caption with an arrow, CardTitle with a rule under it, and
 * plain CardHeader), which made the page read as parts from different
 * places.
 */
export function AnalyticsPanel({
  title,
  description,
  action,
  flush,
  className,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  action?: { label?: string; href: React.ComponentProps<typeof Link>["href"] };
  /** Body runs edge to edge under a rule, for tables and lists. */
  flush?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card",
        className,
      )}
    >
      <header className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
          {description && (
            <p className="mt-0.5 text-[13px] text-muted-foreground">
              {description}
            </p>
          )}
        </div>
        {action && (
          <Link
            href={action.href}
            className="group inline-flex shrink-0 items-center gap-1 rounded text-[13px] font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {action.label ?? "View all"}
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden
            />
          </Link>
        )}
      </header>
      <div className={cn("flex-1", flush ? "border-t" : "px-5 pb-5")}>
        {children}
      </div>
    </section>
  );
}

/** A panel's "nothing here yet" line, centred in the space a list takes. */
export function PanelEmpty({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-40 items-center justify-center px-5 py-10 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}
