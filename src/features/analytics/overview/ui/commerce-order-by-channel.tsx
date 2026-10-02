/* eslint-disable @typescript-eslint/no-explicit-any */
// src/features/analytics/commerce/ui/commerce-orders-by-channel-pie.tsx
"use client";

import { ChartPie } from "lucide-react";
import * as React from "react";
import { Pie, PieChart, Label } from "recharts";

import {
  AnalyticsPanel,
  PanelEmpty,
} from "@/features/analytics/core/ui/analytics-panel";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";

import { useCommerceOrdersByChannel } from "../hooks/use-commerce-overview";
import { useFormatMoney } from "@/shared/utils/format-money";

type OrdersByChannelPoint = {
  channel: string; // "online" | "manual" | "pos" | "unknown"
  label: string; // pretty label
  value: number; // revenueMinor (we'll treat as revenue)
  ordersCount: number;
  revenueMinor: number;
};

function channelKey(c: string) {
  const v = String(c ?? "unknown").toLowerCase();
  if (v === "pos") return "pos";
  if (v === "manual") return "manual";
  if (v === "online") return "online";
  return "unknown";
}

// Shades of the brand blue rather than blue, orange, green and red: the
// ring compares parts of one whole, which tints say as well as hues do,
// without adding three more colours to the page.
const chartConfig = {
  value: { label: "Sales" },
  online: { label: "Online", color: "var(--primary)" },
  pos: {
    label: "POS",
    color: "color-mix(in srgb, var(--primary) 55%, white)",
  },
  manual: {
    label: "Manual",
    color: "color-mix(in srgb, var(--primary) 28%, white)",
  },
  unknown: { label: "Unknown", color: "var(--border)" },
} satisfies ChartConfig;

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
    return (
      rows
        .map((r) => {
          const key = channelKey(r.channel);
          return {
            ...r,
            channelKey: key,
            // pie uses revenue
            value: Number(r.revenueMinor ?? r.value ?? 0),
            // ChartContainer uses --color-{key}
            fill: `var(--color-${key})`,
          };
        })
        // optional: hide 0 slices
        .filter((r) => Number(r.value) > 0)
    );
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
      {/* No sales: the empty-state tile, not an empty ring. */}
      {!q.isLoading && !data.length ? (
        <PanelEmpty icon={<ChartPie />}>
          No sales in this period yet.
        </PanelEmpty>
      ) : (
        <div>
          <ChartContainer
            config={chartConfig}
            className="mx-auto aspect-square max-h-[260px]"
          >
            <PieChart>
              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    hideLabel
                    formatter={(_value, _name, item) => {
                      const payload = item?.payload as any;
                      const revenueMinor = Number(payload?.value ?? 0);
                      // The slice's channel, not a generic "Sales", so the
                      // tooltip says which part of the ring you're on.
                      return [
                        money(revenueMinor / 100),
                        payload?.label ?? "Sales",
                      ];
                    }}
                  />
                }
              />

              <Pie
                data={data}
                dataKey="value"
                nameKey="label"
                innerRadius={60}
                strokeWidth={3}
              >
                <Label
                  position="center"
                  content={({ viewBox }) => {
                    if (!viewBox || !("cx" in viewBox) || !("cy" in viewBox))
                      return null;

                    const cx = (viewBox as any).cx;
                    const cy = (viewBox as any).cy;

                    return (
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        dominantBaseline="middle"
                      >
                        {/* The pair sits centred on the hole, 24px apart:
                          at 18px they all but touched. */}
                        <tspan
                          x={cx}
                          y={cy - 9}
                          className="text-xl font-semibold fill-foreground"
                        >
                          {new Intl.NumberFormat().format(totalOrders)}
                        </tspan>
                        <tspan
                          x={cx}
                          y={cy + 15}
                          className="text-xs fill-muted-foreground"
                        >
                          {totalOrders === 1 ? "order" : "orders"}
                        </tspan>
                      </text>
                    );
                  }}
                />
              </Pie>
            </PieChart>
          </ChartContainer>

          {/* ✅ Legend/list under chart */}
          <div className="mt-4 space-y-2">
            {data.map((r, i) => {
              const pct =
                totalRevenueMinor > 0 ? Number(r.value) / totalRevenueMinor : 0;

              return (
                <div
                  key={`${r.channelKey}-${i}`}
                  className="flex items-center justify-between text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      // The chart's --color-* variables only exist inside
                      // ChartContainer, so the key below it reads the config.
                      style={{
                        backgroundColor: (
                          chartConfig[
                            r.channelKey as keyof typeof chartConfig
                          ] as { color?: string }
                        ).color,
                      }}
                    />
                    <span className="text-muted-foreground">{r.label}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-medium">
                      {money(Number(r.value) / 100)}
                    </span>
                    <span className="w-12 text-xs text-right text-muted-foreground">
                      {/* pct is a 0–1 share: shown raw, 62% read as "1%". */}
                      {(pct * 100).toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {q.isLoading ? (
            <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
          ) : null}
        </div>
      )}
    </AnalyticsPanel>
  );
}
