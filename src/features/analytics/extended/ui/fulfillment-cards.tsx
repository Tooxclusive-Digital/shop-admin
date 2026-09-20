"use client";

import { Clock, CheckCircle2, Package } from "lucide-react";
import type { Delta, FulfillmentStats } from "../types/extended-analytics.type";
import { TrendBadge } from "@/shared/ui/trend-badge";
import {
  statCardAccent,
  statCardBg,
  statCardIconTile,
} from "@/shared/lib/stat-card-accent";

function DeltaBadge({
  delta,
  invertGood,
}: {
  delta: Delta;
  invertGood?: boolean;
}) {
  return <TrendBadge pct={delta.changePct} invertGood={invertGood} size="sm" />;
}

function StatCard({
  label,
  value,
  subvalue,
  delta,
  icon,
  iconColor,
  invertGood,
}: {
  label: string;
  value: string;
  subvalue?: string;
  delta: Delta;
  icon: React.ReactNode;
  iconColor: string;
  invertGood?: boolean;
}) {
  const accent = statCardAccent(iconColor);

  return (
    <div
      className="rounded-xl border p-4 min-h-[110px] flex flex-col justify-between"
      style={statCardBg(accent)}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className="flex h-6 w-6 items-center justify-center rounded-full"
          style={statCardIconTile(accent)}
        >
          {icon}
        </span>
      </div>
      <div className="flex items-end justify-between">
        <div>
          <div className="text-lg font-bold text-foreground">{value}</div>
          {subvalue && (
            <div className="text-xs text-muted-foreground">{subvalue}</div>
          )}
        </div>
        <DeltaBadge delta={delta} invertGood={invertGood} />
      </div>
    </div>
  );
}

export function FulfillmentCards({
  data,
  isLoading,
}: {
  data?: FulfillmentStats;
  isLoading: boolean;
}) {
  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="min-h-[100px] rounded-xl border bg-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  const avgHours = data.avgFulfillmentHours.current;
  const avgDisplay =
    avgHours < 24
      ? `${avgHours.toFixed(1)}h`
      : `${(avgHours / 24).toFixed(1)}d`;

  const prevHours = data.avgFulfillmentHours.previous;
  const prevDisplay =
    prevHours < 24
      ? `${prevHours.toFixed(1)}h`
      : `${(prevHours / 24).toFixed(1)}d`;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <StatCard
        label="Avg Fulfillment Time"
        value={avgDisplay}
        subvalue={`prev: ${prevDisplay}`}
        delta={data.avgFulfillmentHours}
        icon={<Clock className="h-4 w-4" />}
        iconColor="text-amber-500"
        invertGood
      />
      <StatCard
        label="On-Time Rate"
        value={`${(data.onTimeRate.current * 100).toFixed(1)}%`}
        subvalue="within 48h"
        delta={data.onTimeRate}
        icon={<CheckCircle2 className="h-4 w-4" />}
        iconColor="text-emerald-500"
      />
      <StatCard
        label="Orders Fulfilled"
        value={new Intl.NumberFormat().format(data.totalFulfilled.current)}
        delta={data.totalFulfilled}
        icon={<Package className="h-4 w-4" />}
        iconColor="text-blue-500"
      />
    </div>
  );
}
