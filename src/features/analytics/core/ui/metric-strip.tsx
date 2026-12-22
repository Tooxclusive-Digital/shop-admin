"use client";

import * as React from "react";
import { Skeleton } from "@/shared/ui/skeleton";
import { Popover, PopoverAnchor, PopoverContent } from "@/shared/ui/popover";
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
  /** What the change is measured against, e.g. "vs prev 30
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
  /** Shown in a card under the figure while it's hovered or focused
   * (tapped, on a phone), with the other figures faded back. */
  detail?: React.ReactNode;
};

/** "+12.4%" in green when it's good news, red when it isn't. No arrow:
 * the sign already says which way it went. */
export function Delta({
  pct,
  invertGood,
}: {
  pct: number;
  invertGood?: boolean;
}) {
  const good = invertGood ? pct < 0 : pct > 0;
  const sign = pct > 0 ? "+" : pct < 0 ? "−" : "";
  return (
    <span
      className={cn(
        "font-medium tabular-nums",
        pct === 0
          ? "text-muted-foreground"
          : good
            ? "text-emerald-700 dark:text-emerald-400"
            : "text-rose-700 dark:text-rose-400",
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

/** The thin rule before a figure, once the figures share a row: none at a
 * row's start. */
function ruleFor(position: number, count: number) {
  if (position <= 0) return null;
  if (count === 5) return "@3xl/metrics:border-l @3xl/metrics:pl-6";
  // Three to a row, then six.
  if (count === 6 && position % 3 === 0)
    return "@5xl/metrics:border-l @5xl/metrics:pl-6";
  return "@2xl/metrics:border-l @2xl/metrics:pl-6";
}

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
  small = false,
}: {
  lead?: StripMetric;
  metrics: StripMetric[];
  isLoading?: boolean;
  /** Home's glance: the lead on a row of its own, the rest smaller, and each figure's change beside it
   * rather than on a line of its own (its card says what it's against). */
  small?: boolean;
}) {
  const items = lead ? [lead, ...metrics] : metrics;
  const leadOnTop = small && !!lead;
  const inRow = leadOnTop ? metrics.length : items.length;

  // Which figure's card is open. Opening waits a beat, so sweeping the
  // pointer across the row doesn't flash cards; once one is open, moving
  // to the next switches straight away.
  const [openIndex, setOpenIndex] = React.useState<number | null>(null);
  const showTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(
    () => () => {
      clearTimeout(showTimer.current);
      clearTimeout(hideTimer.current);
    },
    [],
  );
  const show = (i: number) => {
    clearTimeout(hideTimer.current);
    clearTimeout(showTimer.current);
    if (openIndex !== null) setOpenIndex(i);
    else showTimer.current = setTimeout(() => setOpenIndex(i), 120);
  };
  const hide = () => {
    clearTimeout(showTimer.current);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setOpenIndex(null), 80);
  };

  return (
    <div className="@container/metrics">
      <dl className={cn("grid grid-cols-2 gap-x-6 gap-y-6", COLUMNS[inRow])}>
        {items.map((m, i) => {
          const isLead = !!lead && i === 0;
          const block = (
            <div
              key={m.label}
              {...(m.detail && {
                tabIndex: 0,
                onMouseEnter: () => show(i),
                onMouseLeave: hide,
                onFocus: () => show(i),
                onBlur: hide,
              })}
              className={cn(
                "flex min-w-0 flex-col transition-opacity duration-150",
                leadOnTop && isLead && "col-span-full pb-1",
                openIndex !== null && openIndex !== i && "opacity-40",
                m.detail &&
                  "cursor-default outline-none focus-visible:ring-[3px] focus-visible:ring-ring/20",
                ruleFor(leadOnTop ? i - 1 : i, inRow),
              )}
            >
              <dt
                className={cn(
                  "flex items-center gap-1.5 text-muted-foreground",
                  small ? "text-[13px]" : "text-[14px]",
                )}
              >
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
                  className={cn(
                    "mt-2",
                    isLead
                      ? small
                        ? "h-9 w-40"
                        : "h-8 w-32"
                      : small
                        ? "h-5 w-16"
                        : "h-6 w-20",
                  )}
                />
              ) : (
                <>
                  <dd
                    className={cn(
                      "mt-1.5 truncate font-semibold tracking-tight tabular-nums",
                      small && "flex items-baseline gap-2",
                      isLead
                        ? small
                          ? "text-[34px] leading-10 tracking-[-0.03em]"
                          : "text-2xl leading-tight"
                        : small
                          ? "text-[17px]"
                          : "text-lg",
                      m.empty && "text-muted-foreground/50",
                    )}
                    // Its card shows the figure: no tooltip over it.
                    title={m.detail ? undefined : m.value}
                  >
                    {m.empty ? (
                      "—"
                    ) : small ? (
                      <>
                        <span className="truncate">
                          {m.money ? <MoneyFigure value={m.value} /> : m.value}
                        </span>
                        {m.deltaPct != null && (
                          <span className="shrink-0 text-[13px] font-normal tracking-normal">
                            <Delta pct={m.deltaPct} invertGood={m.invertGood} />
                          </span>
                        )}
                      </>
                    ) : m.money ? (
                      <MoneyFigure value={m.value} />
                    ) : (
                      m.value
                    )}
                  </dd>
                  {(small
                    ? m.previous || m.hint
                    : m.deltaPct != null || m.previous || m.hint) && (
                    <dd
                      className={cn(
                        "mt-1 text-muted-foreground",
                        small ? "text-[13px]" : "text-[14px]",
                      )}
                    >
                      {m.deltaPct != null && !m.empty && !small && (
                        <>
                          <Delta pct={m.deltaPct} invertGood={m.invertGood} />
                          {m.comparison && <> {m.comparison}</>}
                        </>
                      )}
                      {m.previous && <> from {m.previous}</>}
                      {m.hint && (
                        <>
                          {(m.deltaPct != null && !m.empty && !small) ||
                          m.previous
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
          if (!m.detail) return block;
          return (
            <Popover
              key={m.label}
              open={openIndex === i}
              onOpenChange={(open) => {
                if (!open) setOpenIndex(null);
              }}
            >
              <PopoverAnchor asChild>{block}</PopoverAnchor>
              {/* Read-only, so it never takes the pointer or the focus:
                  moving off the figure closes it. */}
              <PopoverContent
                side="bottom"
                align="center"
                sideOffset={12}
                onOpenAutoFocus={(e) => e.preventDefault()}
                onCloseAutoFocus={(e) => e.preventDefault()}
                className="pointer-events-none w-[560px] max-w-[calc(100vw-2rem)] p-5"
              >
                {m.detail}
              </PopoverContent>
            </Popover>
          );
        })}
      </dl>
    </div>
  );
}
