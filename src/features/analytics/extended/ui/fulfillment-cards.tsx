"use client";

import type { FulfillmentStats } from "../types/extended-analytics.type";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";

function fmtDuration(hours: number) {
  return hours < 24 ? `${hours.toFixed(1)}h` : `${(hours / 24).toFixed(1)}d`;
}

export function FulfillmentCards({
  data,
  isLoading,
}: {
  data?: FulfillmentStats;
  isLoading: boolean;
}) {
  const ready = !isLoading && !!data;

  return (
    <MetricStrip
      isLoading={!ready}
      metrics={[
        {
          label: "Avg. time to fulfil",
          value: ready ? fmtDuration(data.avgFulfillmentHours.current) : "",
          deltaPct: data?.avgFulfillmentHours.changePct ?? null,
          invertGood: true,
          previous:
            ready &&
            (data.avgFulfillmentHours.current ||
              data.avgFulfillmentHours.previous)
              ? fmtDuration(data.avgFulfillmentHours.previous)
              : undefined,
        },
        {
          label: "On-time rate",
          value: ready ? `${(data.onTimeRate.current * 100).toFixed(1)}%` : "",
          deltaPct: data?.onTimeRate.changePct ?? null,
          hint: "fulfilled within 48h",
        },
        {
          label: "Orders fulfilled",
          value: ready
            ? new Intl.NumberFormat().format(data.totalFulfilled.current)
            : "",
          deltaPct: data?.totalFulfilled.changePct ?? null,
        },
      ]}
    />
  );
}
