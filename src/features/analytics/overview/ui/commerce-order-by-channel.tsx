/* eslint-disable @typescript-eslint/no-explicit-any */
// src/features/analytics/commerce/ui/commerce-orders-by-channel-pie.tsx
"use client";

import * as React from "react";
import Image from "next/image";
import { Pie, PieChart, Sector, Label } from "recharts";
import type { PieSectorDataItem } from "recharts/types/polar/Pie";

import { AnalyticsPanel } from "@/features/analytics/core/ui/analytics-panel";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";

import { useCommerceOrdersByChannel } from "../hooks/use-commerce-overview";
import { useFormatMoney } from "@/shared/utils/format-money";
import { CHANNEL_OPTIONS_BY_VALUE } from "@/features/orders/config/channel-options";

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

const chartConfig = {
  value: { label: "Sales" },
  online: { label: "Online", color: "var(--chart-1)" },
  pos: { label: "POS", color: "var(--chart-2)" },
  manual: { label: "Manual", color: "var(--chart-3)" },
  unknown: { label: "Unknown", color: "var(--chart-4)" },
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

  const desc = React.useMemo(() => {
    if (!range.from || !range.to) return "";
    const from = new Date(range.from);
    const to = new Date(range.to);
    const fmt = (d: Date) =>
      d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return `${fmt(from)} – ${fmt(to)}`;
  }, [range.from, range.to]);

  const totalRevenueMinor = React.useMemo(
    () => data.reduce((acc, r) => acc + (Number(r.value) || 0), 0),
    [data],
  );

  const totalOrders = React.useMemo(
    () => data.reduce((acc, r) => acc + (Number(r.ordersCount) || 0), 0),
    [data],
  );

  const [activeIndex, setActiveIndex] = React.useState(0);

  React.useEffect(() => {
    setActiveIndex(0);
  }, [range.from, range.to, activeStoreId]);

  return (
    <AnalyticsPanel
      title="Sales by channel"
      description={desc}
      className="h-full"
    >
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
              strokeWidth={5}
              activeIndex={Math.min(activeIndex, Math.max(data.length - 1, 0))}
              onMouseEnter={(_, idx) => setActiveIndex(idx)}
              activeShape={({
                outerRadius = 0,
                ...props
              }: PieSectorDataItem) => (
                <Sector {...props} outerRadius={outerRadius + 10} />
              )}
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
            const option = CHANNEL_OPTIONS_BY_VALUE[r.channel];

            return (
              <div
                key={`${r.channelKey}-${i}`}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  {option?.type === "icon" ? (
                    <option.Icon
                      className="h-3.5 w-3.5"
                      style={{ color: option.color }}
                    />
                  ) : option?.type === "image" ? (
                    <Image
                      src={option.src}
                      alt=""
                      width={14}
                      height={14}
                      className="h-3.5 w-3.5 object-contain"
                      unoptimized
                    />
                  ) : (
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: `var(--color-${r.channelKey})`,
                      }}
                    />
                  )}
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

        {/* States */}
        {q.isLoading ? (
          <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
        ) : !data.length ? (
          <div className="mt-3 text-xs text-muted-foreground">No data yet.</div>
        ) : null}
      </div>
    </AnalyticsPanel>
  );
}
