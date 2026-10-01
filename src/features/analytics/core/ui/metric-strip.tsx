"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { TrendBadge } from "@/shared/ui/trend-badge";
import { MoneyFigure } from "@/shared/ui/money-figure";
import { cn } from "@/lib/utils";

export type StripMetric = {
  label: string;
  /** Already formatted. */
  value: string;
  /** Sets the currency symbol small, so the figure leads. */
  money?: boolean;
  deltaPct?: number | null;
  /** For figures where down is good: discounts, refunds, fulfilment time. */
  invertGood?: boolean;
  /** A short line of context under the figure, e.g. "₦2.1M last period". */
  hint?: string;
  /** Points for a small trend line beside the label. */
  spark?: number[];
};

function Figure({
  metric,
  onColor,
  className,
}: {
  metric: StripMetric;
  onColor?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "truncate font-semibold tracking-tight tabular-nums",
        className,
      )}
      title={metric.value}
    >
      {metric.money ? (
        <MoneyFigure value={metric.value} onColor={onColor} />
      ) : (
        metric.value
      )}
    </div>
  );
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;
  const w = 72;
  const h = 22;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0 text-primary/70"
      aria-hidden
    >
      <polyline
        points={coords}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// Literal class names per count, so Tailwind sees them. Four sit 2×2 then
// in a row; three stack then sit in a row.
const COLUMNS: Record<number, string> = {
  2: "grid-cols-2",
  3: "grid-cols-1 @lg/strip:grid-cols-3",
  4: "grid-cols-2 @xl/strip:grid-cols-4",
};

/**
 * A section's headline numbers, in the same shape as the Overview
 * homepage: one card of figures divided by hairlines, with an optional
 * lead figure in brand blue beside it. It replaces rows of separate
 * tiles each washed in a different colour, which gave every number the
 * same weight and made the page look busier than the data.
 *
 * Container queries rather than breakpoints, so the layout follows the
 * room the strip actually has, which changes with the sidebar.
 */
export function MetricStrip({
  lead,
  metrics,
  isLoading,
}: {
  lead?: StripMetric;
  metrics: StripMetric[];
  isLoading?: boolean;
}) {
  return (
    <div className="@container/metrics">
      <div className={cn("grid gap-3", lead && "@4xl/metrics:grid-cols-3")}>
        {lead && (
          <div className="flex flex-col justify-between gap-4 rounded-xl bg-primary p-4 text-primary-foreground">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] text-primary-foreground/75">
                {lead.label}
              </span>
              {!isLoading && (
                <TrendBadge
                  pct={lead.deltaPct ?? null}
                  invertGood={lead.invertGood}
                  onColor
                />
              )}
            </div>
            {isLoading ? (
              <Skeleton className="h-8 w-32 bg-white/20" />
            ) : (
              <div>
                <Figure metric={lead} onColor className="text-[1.75rem]" />
                {lead.hint && (
                  <div className="mt-1 text-xs text-primary-foreground/75">
                    {lead.hint}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* The 1px gap shows the border colour behind the cells. */}
        <div
          className={cn(
            "@container/strip overflow-hidden rounded-xl border bg-card",
            lead && "@4xl/metrics:col-span-2",
          )}
        >
          <div
            className={cn(
              "grid h-full gap-px bg-border",
              COLUMNS[metrics.length] ?? "grid-cols-2",
            )}
          >
            {metrics.map((m) => (
              <div
                key={m.label}
                className="flex min-w-0 flex-col justify-between gap-3 bg-card p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[13px] text-muted-foreground">
                    {m.label}
                  </span>
                  {!isLoading && m.spark && <Sparkline points={m.spark} />}
                </div>
                {isLoading ? (
                  <Skeleton className="h-7 w-24" />
                ) : (
                  <div className="flex min-w-0 flex-col gap-1">
                    <Figure metric={m} className="text-xl" />
                    {/* Wraps rather than truncates: a hint like "3 refunded
                        orders" drops under the trend in a narrow cell. */}
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5">
                      <TrendBadge
                        pct={m.deltaPct ?? null}
                        invertGood={m.invertGood}
                      />
                      {m.hint && (
                        <span className="text-xs text-muted-foreground">
                          {m.hint}
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
