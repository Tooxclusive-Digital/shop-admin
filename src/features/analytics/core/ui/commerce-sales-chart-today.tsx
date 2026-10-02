"use client";

import { ChartLine } from "lucide-react";
import * as React from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
} from "recharts";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";
import { useFormatMoney } from "@/shared/utils/format-money";

type Bucket = "15m" | "day" | "month";
type SalesTimeseriesPoint = { t: string; orders: number; salesMinor: number };

const chartConfig = {
  salesMinor: { label: "Sales", color: "var(--chart-1)" },
  // Orders in a muted grey, drawn faint: the context line behind sales,
  // so the chart keeps one colour instead of adding orange to a page
  // that already has plenty.
  orders: { label: "Orders", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

function diffDays(fromIso: string, toIso: string) {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  const ms = Math.max(0, to - from);
  return ms / (24 * 60 * 60 * 1000);
}

function fmtXAxis(iso: string, bucket: Bucket) {
  const d = new Date(iso);
  if (bucket === "15m") {
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (bucket === "month") {
    return d.toLocaleDateString(undefined, { month: "short" });
  }
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function fmtTooltipLabel(iso: string, bucket: Bucket) {
  const d = new Date(iso);
  if (bucket === "15m") {
    return d.toLocaleString(undefined, {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (bucket === "month") {
    return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }
  return d.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function CommerceSalesChartToday({
  range,
  title = "Sales over time",
  description,
  data,
  isLoading,
  bucket: bucketProp,
}: {
  // keep range so we can infer bucket if parent doesn’t pass it
  range: { from: string; to: string };
  title?: string;
  description?: string;

  // ✅ passed from parent bundle
  data: SalesTimeseriesPoint[] | null | undefined;
  isLoading?: boolean;

  // ✅ parent can pass bucket (preferred)
  bucket?: Bucket;
}) {
  const { fromMinor } = useFormatMoney();

  // ✅ infer bucket from range length (only used if parent didn’t pass bucket)
  const inferredBucket = React.useMemo<Bucket>(() => {
    const days = diffDays(range.from, range.to);
    if (days <= 1.05) return "15m";
    if (days >= 330) return "month";
    return "day";
  }, [range.from, range.to]);

  const bucket = bucketProp ?? inferredBucket;

  const safeData = (data ?? []) as SalesTimeseriesPoint[];

  return (
    <AnalyticsPanel title={title} description={description} className="h-full">
      {/* No sales: the empty-state tile, not an empty chart with a line
          of text under it. */}
      {!isLoading && !safeData.length ? (
        <PanelEmpty icon={<ChartLine />}>
          No sales in this period yet.
        </PanelEmpty>
      ) : (
        <div className="flex flex-col">
          <ChartContainer
            config={chartConfig}
            className="aspect-auto h-80 w-full"
          >
            {/* ComposedChart, not AreaChart: AreaChart only draws <Area>
              children, so the orders <Line> never appeared. */}
            <ComposedChart data={safeData}>
              <defs>
                <linearGradient id="fillSalesFlex" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor="var(--color-salesMinor)"
                    stopOpacity={0.14}
                  />
                  <stop
                    offset="95%"
                    stopColor="var(--color-salesMinor)"
                    stopOpacity={0.02}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid vertical={false} />

              <XAxis
                dataKey="t"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={(v) => fmtXAxis(String(v), bucket)}
              />

              {/* Orders get their own hidden scale. On the sales axis a
                count of 12 against sales in the millions drew as a flat
                line along the bottom. */}
              <YAxis yAxisId="orders" orientation="right" hide />
              <YAxis
                yAxisId="sales"
                domain={[0, "dataMax"]}
                tickLine={false}
                axisLine={false}
                width={40}
                tickFormatter={(v) => {
                  const n = Number(v);
                  if (!Number.isFinite(n)) return "";
                  // v is a raw salesMinor (kobo) value from the chart data —
                  // divide by 100 before formatting, same as the tooltip.
                  return new Intl.NumberFormat(undefined, {
                    notation: "compact",
                  }).format(n / 100);
                }}
              />

              <ChartTooltip
                cursor={false}
                content={
                  <ChartTooltipContent
                    indicator="dot"
                    labelFormatter={(value) =>
                      fmtTooltipLabel(String(value), bucket)
                    }
                    formatter={(value, name) => {
                      if (name === "salesMinor") {
                        return [fromMinor(Number(value)), "Sales"];
                      }
                      if (name === "orders") {
                        return [
                          new Intl.NumberFormat().format(Number(value)),
                          "Orders",
                        ];
                      }
                      return [String(value), String(name)];
                    }}
                  />
                }
              />

              <Area
                yAxisId="sales"
                dataKey="salesMinor"
                type="monotone"
                fill="url(#fillSalesFlex)"
                stroke="var(--color-salesMinor)"
                strokeWidth={2}
              />

              <Line
                yAxisId="orders"
                dataKey="orders"
                type="monotone"
                stroke="var(--color-orders)"
                strokeOpacity={0.45}
                strokeWidth={1.5}
                dot={false}
              />

              <ChartLegend content={<ChartLegendContent />} />
            </ComposedChart>
          </ChartContainer>

          {isLoading ? (
            <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
          ) : null}
        </div>
      )}
    </AnalyticsPanel>
  );
}
