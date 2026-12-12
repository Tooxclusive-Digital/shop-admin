"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { ChartContainer, type ChartConfig } from "@/shared/ui/chart";
import { MoneyFigure } from "@/shared/ui/money-figure";
import { Delta } from "@/features/analytics/core/ui/metric-strip";

export type DetailPoint = { t: string; value: number | null };

/** How the x-axis reads: times for a day, months for a year, else dates. */
export type DetailAxis = "time" | "date" | "month";

function tickLabel(iso: string, axis: DetailAxis) {
  const d = new Date(iso);
  if (axis === "time") {
    return d.toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  if (axis === "month") {
    return d.toLocaleDateString(undefined, { month: "short" });
  }
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/**
 * A Home figure, opened up: the figure and its change, what it counts,
 * and its line over the period with the period before it dashed behind.
 * Shown in the card under a hovered figure (MetricStrip's detail).
 */
export function MetricDetail({
  label,
  value,
  money,
  deltaPct,
  comparison,
  description,
  current,
  previous,
  color,
  axis,
  formatTick,
  rangeLabel,
  previousRangeLabel,
}: {
  label: string;
  /** Already formatted, as in the row. */
  value: string;
  money?: boolean;
  deltaPct?: number | null;
  comparison: string;
  description: string;
  current: DetailPoint[];
  previous: DetailPoint[];
  /** The figure's own colour, as its small trend line in the row. */
  color: string;
  axis: DetailAxis;
  /** The y-axis' labels, short: "₦1.2M", "40". */
  formatTick: (value: number) => string;
  rangeLabel: string;
  previousRangeLabel: string;
}) {
  // Lined up by position: day 1 against the previous period's day 1.
  const data = current.map((p, i) => ({
    t: p.t,
    current: p.value,
    previous: previous[i]?.value ?? null,
  }));
  const hasData = current.some((p) => (p.value ?? 0) !== 0);

  const config = {
    current: { label: rangeLabel, color },
    previous: { label: previousRangeLabel, color },
  } satisfies ChartConfig;

  return (
    <div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tracking-tight tabular-nums">
          {money ? <MoneyFigure value={value} /> : value}
        </span>
        {deltaPct != null && (
          <span className="text-[13px] text-muted-foreground">
            <Delta pct={deltaPct} /> {comparison}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm font-medium">{label} over time</p>
      <p className="text-[13px] text-muted-foreground">{description}</p>

      {hasData ? (
        <ChartContainer
          config={config}
          className="mt-4 aspect-auto h-44 w-full"
        >
          <LineChart
            data={data}
            margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="t"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(v: string) => tickLabel(v, axis)}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(v: number) => formatTick(v)}
            />
            <Line
              dataKey="previous"
              type="monotone"
              stroke={color}
              strokeOpacity={0.45}
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
            <Line
              dataKey="current"
              type="monotone"
              stroke={color}
              strokeWidth={2}
              dot={false}
              connectNulls
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>
      ) : (
        <p className="mt-4 flex h-24 items-center justify-center text-[13px] text-muted-foreground">
          Nothing in this period yet
        </p>
      )}

      <div className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden
          />
          {rangeLabel}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="size-2 rounded-full opacity-45"
            style={{ backgroundColor: color }}
            aria-hidden
          />
          {previousRangeLabel}
        </span>
      </div>
    </div>
  );
}
