"use client";

import { Users } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from "@/shared/ui/chart";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { NewVsReturningRow } from "../types/extended-analytics.type";
import { Skeleton } from "@/shared/ui/skeleton";
import { MetricStrip } from "@/features/analytics/core/ui/metric-strip";
import {
  AnalyticsPanel,
  PanelEmpty,
} from "@/features/analytics/core/ui/analytics-panel";

// Brand blue for new customers and grey for returning, rather than blue
// and orange: two series need telling apart, not two loud colours.
const chartConfig = {
  newCustomers: { label: "New", color: "var(--primary)" },
  returningCustomers: { label: "Returning", color: "var(--muted-foreground)" },
} satisfies ChartConfig;

export function NewVsReturningChart({
  data,
  isLoading,
}: {
  data?: NewVsReturningRow[];
  isLoading: boolean;
}) {
  const { compactFromMinor } = useFormatMoney();

  const panel = (body: React.ReactNode) => (
    <AnalyticsPanel title="New and returning customers">{body}</AnalyticsPanel>
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <MetricStrip isLoading metrics={PLACEHOLDER_METRICS} />
        {panel(<Skeleton className="h-64 w-full rounded-lg" />)}
      </div>
    );
  }

  if (!data?.length) {
    return panel(
      <PanelEmpty icon={<Users />}>
        No customer orders in this period.
      </PanelEmpty>,
    );
  }

  const totalNew = data.reduce((s, r) => s + r.newCustomers, 0);
  const totalReturning = data.reduce((s, r) => s + r.returningCustomers, 0);
  const totalRevNew = data.reduce((s, r) => s + r.newRevenue, 0);
  const totalRevReturning = data.reduce((s, r) => s + r.returningRevenue, 0);

  const fmt = (n: number) => new Intl.NumberFormat().format(n);

  return (
    <div className="space-y-6">
      <MetricStrip
        metrics={[
          { label: "New customers", value: fmt(totalNew) },
          { label: "Returning customers", value: fmt(totalReturning) },
          {
            label: "Revenue from new",
            value: compactFromMinor(totalRevNew),
            money: true,
          },
          {
            label: "Revenue from returning",
            value: compactFromMinor(totalRevReturning),
            money: true,
          },
        ]}
      />

      {panel(
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="fillNew" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-newCustomers)"
                  stopOpacity={0.15}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-newCustomers)"
                  stopOpacity={0}
                />
              </linearGradient>
              <linearGradient id="fillReturning" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-returningCustomers)"
                  stopOpacity={0.15}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-returningCustomers)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="period"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(v) =>
                new Date(v).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })
              }
            />
            <YAxis tickLine={false} axisLine={false} width={32} />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(v) =>
                    new Date(v).toLocaleDateString(undefined, {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  }
                />
              }
            />
            <Area
              dataKey="newCustomers"
              type="monotone"
              fill="url(#fillNew)"
              stroke="var(--color-newCustomers)"
              strokeWidth={2}
              stackId="a"
            />
            <Area
              dataKey="returningCustomers"
              type="monotone"
              fill="url(#fillReturning)"
              stroke="var(--color-returningCustomers)"
              strokeWidth={2}
              stackId="a"
            />
            <ChartLegend content={<ChartLegendContent />} />
          </AreaChart>
        </ChartContainer>,
      )}
    </div>
  );
}

const PLACEHOLDER_METRICS = [
  { label: "New customers", value: "" },
  { label: "Returning customers", value: "" },
  { label: "Revenue from new", value: "" },
  { label: "Revenue from returning", value: "" },
];
