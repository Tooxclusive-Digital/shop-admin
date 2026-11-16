"use client";

import { useFormatMoney } from "@/shared/utils/format-money";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

/**
 * The Overview homepage's numbers, in the same plain row as the
 * Analytics page: gross sales leads, set larger, and the four supporting
 * figures sit beside it, separated by thin rules. It replaced a brand-blue
 * hero card beside a bordered grid of tiles.
 *
 * Takes data already loaded by WebsiteOverviewClient (one home-summary
 * request) rather than fetching its own.
 */
export function OverviewSummaryCards({
  showSales = true,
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
  liveVisitors,
  trends,
}: {
  /** False for a role that sees traffic but not sales. */
  showSales?: boolean;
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
  /** Visitors on the website right now, for plans with the Live view.
   * Undefined leaves the figure out. */
  liveVisitors?: number | null;
  /** Each figure's values over the period, for the small trend lines. */
  trends?: {
    sales?: number[];
    orders?: number[];
    aov?: number[];
    visits?: number[];
    pageViews?: number[];
  };
}) {
  // Each figure in its own colour, from the chart palette (globals.css).
  const trend = (values: number[] | undefined, color: string) =>
    values && values.length > 1 ? { values, color } : undefined;
  const { compactFromMinor } = useFormatMoney();
  const money = (minor?: number | null) =>
    compactFromMinor(minor ?? 0, currency ?? undefined);

  const visitsMetric = {
    label: "Visits",
    value: fmtInt(visits ?? 0),
    empty: !visits,
    deltaPct: visitsDeltaPct ?? null,
    trend: trend(trends?.visits, "var(--channel-online)"),
  };
  // Right now, not for the period: last in the row, with a live dot, and
  // the way into the Live view.
  const liveMetric =
    liveVisitors === undefined
      ? []
      : [
          {
            label: "Visitors right now",
            value: fmtInt(liveVisitors ?? 0),
            live: true,
            href: "/analytics/live",
          },
        ];

  const pageViewsMetric = {
    label: "Page views",
    value: fmtInt(pageViews ?? 0),
    empty: !pageViews,
    deltaPct: pageViewsDeltaPct ?? null,
    trend: trend(trends?.pageViews, "var(--chart-7)"),
  };

  if (!showSales) {
    return (
      <MetricStrip
        isLoading={isLoading}
        metrics={[
          { ...visitsMetric, comparison: comparisonLabel },
          pageViewsMetric,
          ...liveMetric,
        ]}
      />
    );
  }

  return (
    <MetricStrip
      isLoading={isLoading}
      lead={{
        label: "Gross sales",
        value: money(grossSalesMinor),
        money: true,
        empty: !grossSalesMinor,
        deltaPct: grossSalesDeltaPct ?? null,
        // Said once, on the lead figure; the others share it.
        comparison: comparisonLabel,
        hint: !grossSalesMinor ? "No sales in this period yet" : undefined,
        trend: trend(trends?.sales, "var(--chart-1)"),
      }}
      metrics={[
        {
          label: "Orders fulfilled",
          value: fmtInt(fulfilledOrders ?? 0),
          empty: !fulfilledOrders,
          deltaPct: fulfilledOrdersDeltaPct ?? null,
          trend: trend(trends?.orders, "var(--chart-2)"),
        },
        {
          label: "Avg. order value",
          value: money(aovMinor),
          money: true,
          empty: !aovMinor,
          deltaPct: aovDeltaPct ?? null,
          trend: trend(trends?.aov, "var(--chart-6)"),
        },
        visitsMetric,
        pageViewsMetric,
        ...liveMetric,
      ]}
    />
  );
}
