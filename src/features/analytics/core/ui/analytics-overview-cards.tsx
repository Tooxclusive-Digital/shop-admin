"use client";

import type { DashboardOverview } from "../types/dashboard-analytics.type";
import { MetricStrip } from "./metric-strip";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function fmtPct01(n01: number) {
  const pct = Math.max(0, Math.min(1, n01)) * 100;
  return `${pct.toFixed(1)}%`;
}

/** The Website section's headline numbers, each with its trend line. */
export function AnalyticsOverviewCards({
  data,
  isLoading,
  timeseries,
}: {
  data?: DashboardOverview | null;
  isLoading?: boolean;
  timeseries?: { pageViews: number; visits: number }[] | null;
}) {
  const deltas = data?.deltas;
  const ts = timeseries ?? [];

  return (
    <MetricStrip
      isLoading={isLoading}
      metrics={[
        {
          label: "Page views",
          value: fmtInt(data?.pageViews ?? 0),
          deltaPct: deltas?.pageViews?.changePct ?? null,
          spark: ts.map((p) => p.pageViews),
        },
        {
          label: "Visits",
          value: fmtInt(data?.visits ?? 0),
          deltaPct: deltas?.visits?.changePct ?? null,
          spark: ts.map((p) => p.visits),
        },
        {
          label: "Pages per visit",
          value: (data?.pagesPerVisit ?? 0).toFixed(2),
          deltaPct: deltas?.pagesPerVisit?.changePct ?? null,
          spark: ts.map((p) => (p.visits > 0 ? p.pageViews / p.visits : 0)),
        },
        {
          label: "Bounce rate",
          value: fmtPct01(data?.bounceRate ?? 0),
          deltaPct: deltas?.bounceRate?.changePct ?? null,
          invertGood: true,
        },
      ]}
    />
  );
}
