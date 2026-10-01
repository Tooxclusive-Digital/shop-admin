"use client";

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import { Skeleton } from "@/shared/ui/skeleton";
import { TrendBadge } from "@/shared/ui/trend-badge";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

/**
 * "₦3.11M" → symbol and amount, so the symbol can be set smaller and
 * quieter and the figure itself leads. Also handles code prefixes
 * ("NGN 3.11M") and falls back to the whole string.
 */
function splitCurrency(formatted: string) {
  const match = formatted.match(/^([^\d\s.,-]+)\s?(.+)$/);
  return match
    ? { symbol: match[1], amount: match[2] }
    : { symbol: "", amount: formatted };
}

function Money({ value, onColor }: { value: string; onColor?: boolean }) {
  const { symbol, amount } = splitCurrency(value);
  return (
    <>
      {symbol && (
        <span
          className={cn(
            "mr-0.5 align-[0.18em] text-[0.55em] font-medium",
            onColor ? "text-primary-foreground/70" : "text-muted-foreground",
          )}
        >
          {symbol}
        </span>
      )}
      {amount}
    </>
  );
}

type Metric = {
  label: string;
  value: string;
  isMoney?: boolean;
  deltaPct: number | null;
  /** No data in range — a quiet dash rather than a literal 0, and no trend. */
  isEmpty: boolean;
};

function MetricValue({
  metric,
  isLoading,
  onColor,
  className,
}: {
  metric: Metric;
  isLoading?: boolean;
  /** Sitting on the brand-blue card: light tints instead of greys. */
  onColor?: boolean;
  className?: string;
}) {
  if (isLoading) {
    return <Skeleton className={cn("h-7 w-24", onColor && "bg-white/20")} />;
  }
  return (
    <div
      className={cn(
        "font-semibold tabular-nums tracking-tight",
        metric.isEmpty &&
          (onColor ? "text-primary-foreground/50" : "text-muted-foreground/50"),
        className,
      )}
    >
      {metric.isEmpty ? (
        "—"
      ) : metric.isMoney ? (
        <Money value={metric.value} onColor={onColor} />
      ) : (
        metric.value
      )}
    </div>
  );
}

/**
 * The Overview homepage's numbers. Gross sales leads — it is the figure a
 * merchant opens the dashboard to see — and the four supporting metrics
 * share one card, divided by hairlines, instead of five identical tiles
 * each tinted a different colour, which gave every number the same weight.
 *
 * Takes data already loaded by WebsiteOverviewClient (one home-summary
 * request) rather than fetching its own.
 */
export function OverviewSummaryCards({
  grossSalesMinor,
  grossSalesDeltaPct,
  fulfilledOrders,
  fulfilledOrdersDeltaPct,
  pageViews,
  pageViewsDeltaPct,
  visits,
  visitsDeltaPct,
  aovMinor,
  aovDeltaPct,
  isLoading,
  currency,
  comparisonLabel = "vs the period before",
}: {
  grossSalesMinor?: number | null;
  grossSalesDeltaPct?: number | null;
  fulfilledOrders?: number | null;
  fulfilledOrdersDeltaPct?: number | null;
  pageViews?: number | null;
  pageViewsDeltaPct?: number | null;
  visits?: number | null;
  visitsDeltaPct?: number | null;
  aovMinor?: number | null;
  aovDeltaPct?: number | null;
  isLoading?: boolean;
  currency?: string | null;
  /** What the trends are measured against, e.g. "vs the previous 30 days". */
  comparisonLabel?: string;
}) {
  const { compactFromMinor } = useFormatMoney();
  const money = (minor?: number | null) =>
    compactFromMinor(minor ?? 0, currency ?? undefined);

  const grossSales: Metric = {
    label: "Gross sales",
    value: money(grossSalesMinor),
    isMoney: true,
    deltaPct: grossSalesDeltaPct ?? null,
    isEmpty: !grossSalesMinor,
  };

  const supporting: Metric[] = [
    {
      label: "Orders fulfilled",
      value: fmtInt(fulfilledOrders ?? 0),
      deltaPct: fulfilledOrdersDeltaPct ?? null,
      isEmpty: !fulfilledOrders,
    },
    {
      label: "Avg. order value",
      value: money(aovMinor),
      isMoney: true,
      deltaPct: aovDeltaPct ?? null,
      isEmpty: !aovMinor,
    },
    {
      label: "Visits",
      value: fmtInt(visits ?? 0),
      deltaPct: visitsDeltaPct ?? null,
      isEmpty: !visits,
    },
    {
      label: "Page views",
      value: fmtInt(pageViews ?? 0),
      deltaPct: pageViewsDeltaPct ?? null,
      isEmpty: !pageViews,
    },
  ];

  return (
    // Container queries, not breakpoints: what matters is the room the
    // cards actually get, which shrinks and grows with the sidebar. (An
    // element can't query its own size, hence the wrapper.)
    <div className="@container/summary">
      <div className="grid gap-3 @4xl/summary:grid-cols-3">
        {/* The one bold element on the page: gross sales in the brand
            colour, so the dashboard reads as SalesCenta and the eye lands
            on the number that matters first. Everything else stays
            neutral. In dark mode the brand blue is mixed into the card
            colour: dark theme's primary is a lighter blue made for
            buttons, which glares as a whole card and costs the white text
            its contrast. */}
        <Card className="gap-3 border-transparent bg-primary py-4 text-primary-foreground dark:bg-[color-mix(in_oklch,var(--primary)_45%,var(--card))]">
          <CardHeader className="px-4">
            <CardDescription className="text-[13px] text-primary-foreground/75">
              {grossSales.label}
            </CardDescription>
            <CardTitle>
              <MetricValue
                metric={grossSales}
                isLoading={isLoading}
                onColor
                className="text-[1.75rem]"
              />
            </CardTitle>
            {!isLoading && !grossSales.isEmpty && (
              <CardAction>
                <TrendBadge pct={grossSales.deltaPct} onColor />
              </CardAction>
            )}
          </CardHeader>
          <CardFooter className="mt-auto px-4 py-0 text-xs text-primary-foreground/75">
            {isLoading
              ? " "
              : grossSales.isEmpty
                ? "No sales in this period yet"
                : comparisonLabel}
          </CardFooter>
        </Card>

        {/* One card, four cells divided by hairlines: the 1px gap shows the
          border colour behind them. 2×2 until there's room for a row. */}
        <Card className="@container/strip overflow-hidden bg-card py-0 @4xl/summary:col-span-2">
          <CardContent className="grid h-full grid-cols-2 gap-px bg-border p-0 @lg/strip:grid-cols-4">
            {supporting.map((metric) => (
              <div
                key={metric.label}
                className="flex min-w-0 flex-col justify-between gap-2 bg-card p-4"
              >
                <div className="text-[13px] text-muted-foreground">
                  {metric.label}
                </div>
                <div className="flex flex-col gap-1">
                  <MetricValue
                    metric={metric}
                    isLoading={isLoading}
                    className="text-xl"
                  />
                  {!isLoading && !metric.isEmpty && (
                    <TrendBadge pct={metric.deltaPct} />
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
