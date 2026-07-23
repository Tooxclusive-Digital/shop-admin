"use client";

import { Bar, BarChart, XAxis, YAxis } from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/shared/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/shared/ui/chart";
import { Skeleton } from "@/shared/ui/skeleton";
import type { TrafficSources } from "../hooks/use-web-insights";

const PALETTE = ["#0050a3", "#fdab3d", "#00c875", "#e2445c", "#8b5cf6", "#0891b2"];

function slug(source: string) {
  return source.toLowerCase().replace(/[^a-z0-9]+/g, "_");
}

export function TrafficSourcesCard({
  data,
  isLoading,
}: {
  data?: TrafficSources | null;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  if (!data?.sources?.length) {
    return (
      <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
        No traffic source data available for this period
      </div>
    );
  }

  const chartData = data.sources.map((row, i) => ({
    key: slug(row.source),
    label: row.source,
    visits: row.visits,
    fill: `var(--color-${slug(row.source)})`,
    color: PALETTE[i % PALETTE.length],
  }));

  const chartConfig = chartData.reduce((acc, d) => {
    acc[d.key] = { label: d.label, color: d.color };
    return acc;
  }, {} as ChartConfig) satisfies ChartConfig;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Traffic sources</CardTitle>
        <CardDescription>
          {data.total.toLocaleString()} visits
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[140px] w-full">
          <BarChart data={chartData} layout="vertical" margin={{ left: 0 }}>
            <YAxis dataKey="key" type="category" hide />
            <XAxis dataKey="visits" type="number" hide />
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Bar dataKey="visits" radius={5} />
          </BarChart>
        </ChartContainer>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
          {chartData.map((d) => (
            <div
              key={d.key}
              className="flex items-center gap-1.5 text-xs text-muted-foreground"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: d.color }}
              />
              {d.label}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
