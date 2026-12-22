/* eslint-disable @typescript-eslint/no-explicit-any */
// src/features/analytics/commerce/ui/commerce-orders-by-channel-pie.tsx
"use client";

import { ChartPie } from "lucide-react";
import * as React from "react";

import {
  AnalyticsPanel,
  PanelEmpty,
} from "@/features/analytics/core/ui/analytics-panel";

import { useCommerceOrdersByChannel } from "../hooks/use-commerce-overview";
import { useFormatMoney } from "@/shared/utils/format-money";
import { channelColor } from "@/shared/config/channel-colors";

type OrdersByChannelPoint = {
  channel: string; // "online" | "manual" | "pos" | "unknown"
  label: string; // pretty label
  value: number; // revenueMinor (we'll treat as revenue)
  ordersCount: number;
  revenueMinor: number;
};

/**
 * Each channel in its own colour, the same as in the orders list
 * (channel-colors.ts). Till sales and walk-in orders from the order page
 * share the walk-in colour; the second is drawn lighter so the two
 * stay apart.
 */
function sliceColor(channel: string) {
  return String(channel).toLowerCase() === "manual"
    ? "var(--channel-walkin-soft)"
    : channelColor(channel);
}

export function CommerceOrdersByChannelPie({
  session,
  activeStoreId,
  range,
}: {
  session: any;
  activeStoreId: string | null;
  range: { from: string; to: string };
}) {
  const { money } = useFormatMoney();

  // ✅ no UI filter for orders vs revenue — always revenue
  const q = useCommerceOrdersByChannel(
    { ...range, storeId: activeStoreId, metric: "revenue" },
    session,
  );

  const data = React.useMemo(() => {
    const rows = (q.data ?? []) as OrdersByChannelPoint[];
    return rows
      .map((r) => {
        return {
          ...r,
          channelKey: String(r.channel ?? "unknown"),
          // The bar shows sales, not the number of orders.
          value: Number(r.revenueMinor ?? r.value ?? 0),
          fill: sliceColor(r.channel),
        };
      })
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value);
  }, [q.data]);

  const totalRevenueMinor = React.useMemo(
    () => data.reduce((acc, r) => acc + (Number(r.value) || 0), 0),
    [data],
  );

  const totalOrders = React.useMemo(
    () => data.reduce((acc, r) => acc + (Number(r.ordersCount) || 0), 0),
    [data],
  );

  return (
    <AnalyticsPanel title="Sales by channel" className="h-full">
      {/* No sales: the empty-state tile, not an empty bar. */}
      {!q.isLoading && !data.length ? (
        <PanelEmpty icon={<ChartPie />}>
          No sales in this period yet.
        </PanelEmpty>
      ) : (
        <div>
          <div className="text-2xl font-semibold tracking-[-0.02em] tabular-nums">
            {money(totalRevenueMinor / 100)}
          </div>
          <div className="mt-0.5 text-[13px] text-muted-foreground">
            from {new Intl.NumberFormat().format(totalOrders)}{" "}
            {totalOrders === 1 ? "order" : "orders"}
          </div>

          {/* The list under it says the same in words. */}
          <div
            aria-hidden
            className="mt-5 flex h-3 gap-[3px] overflow-hidden rounded-full"
          >
            {data.map((r) => (
              <span
                key={r.channelKey}
                style={{ flexGrow: r.value, backgroundColor: r.fill }}
              />
            ))}
          </div>
          <ul className="mt-3 divide-y">
            {data.map((r) => (
              <li
                key={r.channelKey}
                className="flex items-center gap-2.5 py-2.5 text-sm"
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: r.fill }}
                />
                <span className="flex-1">{r.label}</span>
                <span className="font-medium tabular-nums">
                  {money(r.value / 100)}
                </span>
                <span className="w-10 text-right text-[13px] text-muted-foreground tabular-nums">
                  {Math.round((r.value / totalRevenueMinor) * 100)}%
                </span>
              </li>
            ))}
          </ul>

          {q.isLoading ? (
            <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
          ) : null}
        </div>
      )}
    </AnalyticsPanel>
  );
}
