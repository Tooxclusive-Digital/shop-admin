"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { Sparkline } from "@/shared/ui/sparkline";
import { MoneyFigure } from "@/shared/ui/money-figure";
import Link from "next/link";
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
  /** The same figure for the previous period, already formatted. */
  previous?: string;
  /** What the change is measured against, e.g. "vs the previous 30
   * days". Read straight after the change. */
  comparison?: string;
  /** A short extra fact, e.g. "3 refunded orders". */
  hint?: string;
  /** No data in range: a quiet dash instead of a literal 0, and no
   * change line. */
  empty?: boolean;
  /** A figure happening now (visitors right now): a small pulsing dot
   * beside its label. */
  live?: boolean;
  /** Its shape over the period, drawn small under it in its own colour. */
  trend?: { values: number[]; color: string };
  /** Makes the figure a link, e.g. to the page that explains it. */
  href?: string;
};

/** "+12.4%" in green when it's good news, red when it isn't. No arrow:
 * the sign already says which way it went. */
function Delta({ pct, invertGood }: { pct: number; invertGood?: boolean }) {
  const good = invertGood ? pct < 0 : pct > 0;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        pct === 0
          ? "text-muted-foreground"
          : good
            ? "text-emerald-600"
            : "text-rose-600",
      )}
    >
      {sign}
      {Math.abs(pct * 100).toFixed(1)}%
    </span>
  );
}

// Literal class names per count, so Tailwind sees them. Two to a row on
// a phone, all in one row once there's room.
const COLUMNS: Record<number, string> = {
  3: "@2xl/metrics:grid-cols-3",
  4: "@2xl/metrics:grid-cols-4",
  5: "@3xl/metrics:grid-cols-5",
  6: "@2xl/metrics:grid-cols-3 @5xl/metrics:grid-cols-6",
};

/**
 * A section's headline numbers as one plain row, separated by thin rules,
 * straight on the page: no card, no tinted tiles, no sparklines. The
 * lead figure, when there is one, is set larger so the eye has a place
 * to start. The line under each figure says how it moved and what it was
 * before, rather than a generic "vs previous period".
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
  const items = lead ? [lead, ...metrics] : metrics;

  return (
    <div className="@container/metrics">
      <dl
        className={cn(
          "grid grid-cols-2 gap-x-6 gap-y-6",
          COLUMNS[items.length],
        )}
      >
        {items.map((m, i) => {
          const isLead = !!lead && i === 0;
          return (
            <div
              key={m.label}
              className={cn(
                "flex min-w-0 flex-col",
                i > 0 &&
                  (items.length === 6
                    ? // Three to a row, then six: no rule at a row's start.
                      i % 3
                      ? "@2xl/metrics:border-l @2xl/metrics:pl-6"
                      : "@5xl/metrics:border-l @5xl/metrics:pl-6"
                    : "@2xl/metrics:border-l @2xl/metrics:pl-6"),
              )}
            >
              <dt className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                {m.href ? (
                  <Link
                    href={m.href}
                    className="hover:text-foreground hover:underline underline-offset-2"
                  >
                    {m.label}
                  </Link>
                ) : (
                  m.label
                )}
                {m.live && (
                  <span className="relative flex size-1.5" aria-hidden="true">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60 motion-reduce:animate-none" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
                  </span>
                )}
              </dt>
              {isLoading ? (
                <Skeleton
                  className={cn("mt-2", isLead ? "h-8 w-32" : "h-6 w-20")}
                />
              ) : (
                <>
                  <dd
                    className={cn(
                      "mt-1.5 truncate font-semibold tracking-tight tabular-nums",
                      isLead ? "text-2xl leading-tight" : "text-lg",
                      m.empty && "text-muted-foreground/50",
                    )}
                    title={m.value}
                  >
                    {m.empty ? (
                      "—"
                    ) : m.money ? (
                      <MoneyFigure value={m.value} />
                    ) : (
                      m.value
                    )}
                  </dd>
                  {(m.deltaPct != null || m.previous || m.hint) && (
                    <dd className="mt-1 text-[13px] text-muted-foreground">
                      {m.deltaPct != null && !m.empty && (
                        <>
                          <Delta pct={m.deltaPct} invertGood={m.invertGood} />
                          {m.comparison && <> {m.comparison}</>}
                        </>
                      )}
                      {m.previous && <> from {m.previous}</>}
                      {m.hint && (
                        <>
                          {(m.deltaPct != null && !m.empty) || m.previous
                            ? " · "
                            : ""}
                          {m.hint}
                        </>
                      )}
                    </dd>
                  )}
                  {m.trend && !m.empty && (
                    <dd className="mt-2">
                      <Sparkline
                        values={m.trend.values}
                        color={m.trend.color}
                      />
                    </dd>
                  )}
                </>
              )}
            </div>
          );
        })}
      </dl>
    </div>
  );
}
