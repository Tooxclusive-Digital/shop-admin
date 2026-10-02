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
      }}
      metrics={[
        {
          label: "Orders fulfilled",
          value: fmtInt(fulfilledOrders ?? 0),
          empty: !fulfilledOrders,
          deltaPct: fulfilledOrdersDeltaPct ?? null,
        },
        {
          label: "Avg. order value",
          value: money(aovMinor),
          money: true,
          empty: !aovMinor,
          deltaPct: aovDeltaPct ?? null,
        },
        {
          label: "Visits",
          value: fmtInt(visits ?? 0),
          empty: !visits,
          deltaPct: visitsDeltaPct ?? null,
        },
        {
          label: "Page views",
          value: fmtInt(pageViews ?? 0),
          empty: !pageViews,
          deltaPct: pageViewsDeltaPct ?? null,
        },
      ]}
    />
  );
}
