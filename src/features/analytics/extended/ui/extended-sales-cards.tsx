"use client";

import { useFormatMoney } from "@/shared/utils/format-money";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";
import type { ExtendedSalesCards as ExtendedSalesCardsData } from "../types/extended-analytics.type";

const fmtInt = (n: number) => new Intl.NumberFormat().format(n);
const fmtPct = (n01: number) => `${(n01 * 100).toFixed(1)}%`;

/**
 * The Sales section's headline numbers: gross sales leads in brand blue,
 * the rest share one card. Refunded orders is folded into the refund
 * rate's line rather than given a cell of its own, the two being one
 * story.
 */
export function ExtendedSalesCards({
  data,
  isLoading,
}: {
  data?: ExtendedSalesCardsData;
  isLoading: boolean;
}) {
  const { compactFromMinor } = useFormatMoney();
  const ready = !isLoading && !!data;
  // "from ₦0.00" under a ₦0.00 says nothing; only show the previous
  // figure when there's something on one side or the other.
  const prev = (d: { current: number; previous: number }) =>
    ready && (d.current || d.previous)
      ? compactFromMinor(d.previous)
      : undefined;

  return (
    <MetricStrip
      isLoading={!ready}
      lead={{
        label: "Gross sales",
        value: ready ? compactFromMinor(data.grossSalesMinor.current) : "",
        money: true,
        deltaPct: data?.grossSalesMinor.changePct ?? null,
        previous: prev(data?.grossSalesMinor ?? { current: 0, previous: 0 }),
      }}
      metrics={[
        {
          label: "Net sales",
          value: ready ? compactFromMinor(data.netSalesMinor.current) : "",
          money: true,
          deltaPct: data?.netSalesMinor.changePct ?? null,
          previous: prev(data?.netSalesMinor ?? { current: 0, previous: 0 }),
        },
        {
          label: "Avg. order value",
          value: ready ? compactFromMinor(data.aov.current) : "",
          money: true,
          deltaPct: data?.aov.changePct ?? null,
          previous: prev(data?.aov ?? { current: 0, previous: 0 }),
        },
        {
          label: "Discounts given",
          value: ready ? compactFromMinor(data.discountTotalMinor.current) : "",
          money: true,
          deltaPct: data?.discountTotalMinor.changePct ?? null,
          invertGood: true,
          previous: prev(
            data?.discountTotalMinor ?? { current: 0, previous: 0 },
          ),
        },
        {
          label: "Refund rate",
          value: ready ? fmtPct(data.refundRate.current) : "",
          deltaPct: data?.refundRate.changePct ?? null,
          invertGood: true,
          hint: ready
            ? `${fmtInt(data.refundedOrdersCount.current)} refunded ${
                data.refundedOrdersCount.current === 1 ? "order" : "orders"
              }`
            : undefined,
        },
      ]}
    />
  );
}
