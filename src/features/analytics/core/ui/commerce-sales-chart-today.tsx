"use client";

import { ChartLine } from "lucide-react";
import * as React from "react";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";
import { useFormatMoney } from "@/shared/utils/format-money";
import { cn } from "@/lib/utils";

type Bucket = "15m" | "day" | "month";
type SalesTimeseriesPoint = { t: string; orders: number; salesMinor: number };

const chartConfig = {
  salesMinor: { label: "Sales", color: "var(--chart-1)" },
  orders: { label: "Orders", color: "var(--chart-1)" },
} satisfies ChartConfig;

type Measure = keyof typeof chartConfig;

/** Round steps up to the tallest bar, so every label sits on its line. */
function axisTicks(values: number[], smallestStep: number) {
  const rough = Math.max(...values, smallestStep) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  // Whole orders only: a step of 2.5 is fine for money, not for them.
  const nice =
    [1, 2, 2.5, 5, 10].find(
      (n) => n * magnitude >= rough && (n * magnitude) % smallestStep === 0,
    ) ?? 10;
  const step = Math.max(nice * magnitude, smallestStep);
  const count = Math.ceil(Math.max(...values, smallestStep) / step);
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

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
  const { fromMinor, symbol } = useFormatMoney();
  const [measure, setMeasure] = React.useState<Measure>("salesMinor");

  // ✅ infer bucket from range length (only used if parent didn’t pass bucket)
  const inferredBucket = React.useMemo<Bucket>(() => {
    const days = diffDays(range.from, range.to);
    if (days <= 1.05) return "15m";
    if (days >= 330) return "month";
    return "day";
  }, [range.from, range.to]);

  const bucket = bucketProp ?? inferredBucket;

  const safeData = (data ?? []) as SalesTimeseriesPoint[];
  // The smallest step is one order, or one naira in kobo.
  const ticks = axisTicks(
    safeData.map((p) => Number(p[measure]) || 0),
    measure === "orders" ? 1 : 100,
  );
  const today = new Date().toDateString();

  return (
    <AnalyticsPanel
      title={title}
      description={description}
      className="h-full"
      control={
        <div
          role="group"
          aria-label="What the chart shows"
          className="flex shrink-0 rounded-lg bg-muted p-0.5"
        >
          {(Object.keys(chartConfig) as Measure[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={measure === key}
              onClick={() => setMeasure(key)}
              className={cn(
                "h-7 rounded-md border border-transparent px-3 text-[13px] font-medium",
                measure === key
                  ? "border-border bg-card text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {chartConfig[key].label}
            </button>
          ))}
        </div>
      }
    >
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
            <BarChart
              data={safeData}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
              barCategoryGap="28%"
            >
              <CartesianGrid vertical={false} />

              <XAxis
                dataKey="t"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                minTickGap={24}
                tickFormatter={(v) => fmtXAxis(String(v), bucket)}
              />

              <YAxis
                ticks={ticks}
                domain={[0, ticks[ticks.length - 1]]}
                interval={0}
                tickLine={false}
                axisLine={false}
                width={52}
                tickFormatter={(v) => {
                  const n = Number(v);
                  if (!Number.isFinite(n)) return "";
                  const compact = new Intl.NumberFormat(undefined, {
                    notation: "compact",
                  });
                  if (measure === "orders" || !n) return compact.format(n);
                  // v is a raw salesMinor (kobo) value from the chart data —
                  // divide by 100 before formatting, same as the tooltip.
                  return `${symbol()}${compact.format(n / 100)}`;
                }}
              />

              <ChartTooltip
                cursor={{ fill: "var(--muted)" }}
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

              <Bar
                dataKey={measure}
                fill="var(--chart-1)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              >
                {safeData.map((p) => (
                  // Today's bar in coral: it is still filling up.
                  <Cell
                    key={p.t}
                    fill={
                      bucket === "day" && new Date(p.t).toDateString() === today
                        ? "var(--color-coral)"
                        : "var(--chart-1)"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ChartContainer>

          {isLoading ? (
            <div className="mt-3 text-xs text-muted-foreground">Loading…</div>
          ) : null}
        </div>
      )}
    </AnalyticsPanel>
  );
}
