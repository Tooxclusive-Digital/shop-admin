"use client";

import { useFormatMoney } from "@/shared/utils/format-money";
import {
  MetricStrip,
  type StripMetric,
} from "@/features/analytics/core/ui/metric-strip";
import {
  MetricDetail,
  type DetailAxis,
  type DetailPoint,
} from "./metric-detail";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function fmtCompact(n: number) {
  return new Intl.NumberFormat(undefined, { notation: "compact" }).format(n);
}

// Each figure in its own colour, from the chart palette (globals.css),
// for its chart in the card.
const COLORS = {
  sales: "var(--chart-1)",
  orders: "var(--chart-2)",
  aov: "var(--chart-6)",
  visits: "var(--channel-online)",
  pageViews: "var(--chart-7)",
} as const;

type FigureKey = keyof typeof COLORS;

/** Each figure's points this period and the period before, for its card. */
export type SummaryDetails = {
  axis: DetailAxis;
  rangeLabel: string;
  previousRangeLabel: string;
  series: Record<
    FigureKey,
    { current: DetailPoint[]; previous: DetailPoint[] }
  >;
};

const DESCRIPTIONS: Record<FigureKey, string> = {
  sales: "The total of orders fulfilled in the period.",
  orders: "Orders fulfilled in the period.",
  aov: "Gross sales divided by orders fulfilled.",
  visits: "Visits to your website. Browsing several pages is one visit.",
  pageViews: "Pages opened on your website.",
};

/**
 * The Overview homepage's numbers, in the same plain row as the
 * Analytics page: gross sales leads, set larger, and the four supporting
 * figures sit beside it, separated by thin rules, each with its change
 * beside it. Hovering a figure opens a card with its line over the
 * period against the period before, and what the change is against.
 *
 * Takes data already loaded by WebsiteOverviewClient rather than
 * fetching its own.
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
  comparisonLabel = "vs prev period",
  liveVisitors,
  details,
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
  /** What the changes are measured against, e.g. "vs prev 30 days":
   * said in each figure's card, not in the row. */
  comparisonLabel?: string;
  /** Visitors on the website right now, for plans with the Live view.
   * Undefined leaves the figure out. */
  liveVisitors?: number | null;
  /** The cards' charts. Undefined: no cards. */
  details?: SummaryDetails;
}) {
  const { compactFromMinor, symbol } = useFormatMoney();
  const money = (minor?: number | null) =>
    compactFromMinor(minor ?? 0, currency ?? undefined);
  // The card's axis: as short as it can be ("₦7.5M", not "₦7.50M"), so
  // the symbol isn't cut off at the chart's edge.
  const moneyTick = (minor: number) =>
    `${symbol(currency)}${fmtCompact(minor / 100)}`;

  // A figure with its card, once the charts' points are in.
  const figure = (
    key: FigureKey,
    metric: Omit<StripMetric, "detail">,
  ): StripMetric => {
    return {
      ...metric,
      detail: details && (
        <MetricDetail
          label={metric.label}
          value={metric.empty ? "—" : metric.value}
          money={metric.money && !metric.empty}
          deltaPct={metric.empty ? null : metric.deltaPct}
          comparison={comparisonLabel}
          description={DESCRIPTIONS[key]}
          current={details.series[key].current}
          previous={details.series[key].previous}
          color={COLORS[key]}
          axis={details.axis}
          formatTick={metric.money ? moneyTick : fmtCompact}
          rangeLabel={details.rangeLabel}
          previousRangeLabel={details.previousRangeLabel}
        />
      ),
    };
  };

  const visitsMetric = figure("visits", {
    label: "Visits",
    value: fmtInt(visits ?? 0),
    empty: !visits,
    deltaPct: visitsDeltaPct ?? null,
  });
  const pageViewsMetric = figure("pageViews", {
    label: "Page views",
    value: fmtInt(pageViews ?? 0),
    empty: !pageViews,
    deltaPct: pageViewsDeltaPct ?? null,
  });
  // Right now, not for the period: last in the row, with a live dot, and
  // the way into the Live view.
  const liveMetric: StripMetric[] =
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

  if (!showSales) {
    return (
      <MetricStrip
        small
        isLoading={isLoading}
        metrics={[visitsMetric, pageViewsMetric, ...liveMetric]}
      />
    );
  }

  return (
    <MetricStrip
      small
      isLoading={isLoading}
      lead={{
        ...figure("sales", {
          label: "Gross sales",
          value: money(grossSalesMinor),
          money: true,
          empty: !grossSalesMinor,
          deltaPct: grossSalesDeltaPct ?? null,
        }),
        hint: !grossSalesMinor ? "No sales in this period yet" : undefined,
      }}
      metrics={[
        figure("orders", {
          label: "Orders fulfilled",
          value: fmtInt(fulfilledOrders ?? 0),
          empty: !fulfilledOrders,
          deltaPct: fulfilledOrdersDeltaPct ?? null,
        }),
        figure("aov", {
          label: "Avg. order value",
          value: money(aovMinor),
          money: true,
          empty: !aovMinor,
          deltaPct: aovDeltaPct ?? null,
        }),
        visitsMetric,
        pageViewsMetric,
        ...liveMetric,
      ]}
    />
  );
}
