"use client";

import { Eye, Users, Layers, CornerDownLeft } from "lucide-react";
import type { DashboardOverview } from "../types/dashboard-analytics.type";
import { Skeleton } from "@/shared/ui/skeleton";
import { TrendBadge } from "@/shared/ui/trend-badge";
import { statCardAccent, statCardBg } from "@/shared/lib/stat-card-accent";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function fmtPct01(n01: number) {
  const pct = Math.max(0, Math.min(1, n01)) * 100;
  return `${pct.toFixed(1)}%`;
}

function Sparkline({ points }: { points: number[] }) {
  if (points.length < 2) return null;

  const w = 96;
  const h = 24;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const coords = points
    .map((v, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - 2 - ((v - min) / span) * (h - 4);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      className="shrink-0"
      aria-hidden="true"
    >
      <polyline
        points={coords}
        fill="none"
        stroke="#0050a3"
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        className="dark:stroke-[#2b80d9]"
        opacity="0.75"
      />
    </svg>
  );
}

function Stat({
  label,
  value,
  icon,
  iconColor,
  deltaPct,
  invertDeltaGood,
  isLoading,
  spark,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconColor: string;
  deltaPct: number | null;
  invertDeltaGood?: boolean;
  isLoading?: boolean;
  spark?: number[];
}) {
  // Same tinted-wash structure as the Sales tab's cards
  // (CommerceGrossSalesCards / ExtendedSalesCards) via the shared
  // stat-card-accent helpers, so the two tabs read as one system
  // instead of Website looking like a leftover earlier design. The icon
  // tile itself stays plain white rather than taking statCardIconTile's
  // accent tint — on this card's lighter wash a coloured icon reads
  // clearly against white, and a second layer of tinting behind it
  // muddied the icon rather than framing it.
  const accent = statCardAccent(iconColor);

  return (
    <div
      className="flex min-h-[110px] flex-col justify-between rounded-xl border p-4"
      style={statCardBg(accent)}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-full bg-white ${iconColor}`}
        >
          {icon}
        </span>
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {isLoading ? (
            <Skeleton className="h-5 w-24" />
          ) : (
            <div className="text-lg font-bold tabular-nums text-foreground">
              {value}
            </div>
          )}
          {!isLoading && (
            <TrendBadge pct={deltaPct} invertGood={invertDeltaGood} />
          )}
        </div>

        {isLoading ? (
          <Skeleton className="h-6 w-24" />
        ) : spark && spark.length > 1 ? (
          <Sparkline points={spark} />
        ) : null}
      </div>
    </div>
  );
}

export function AnalyticsOverviewCards({
  data,
  isLoading,
  timeseries,
}: {
  data?: DashboardOverview | null;
  isLoading?: boolean;
  timeseries?: { pageViews: number; visits: number }[] | null;
}) {
  const pageViews = fmtInt(data?.pageViews ?? 0);
  const visits = fmtInt(data?.visits ?? 0);
  const pagesPerVisit = (data?.pagesPerVisit ?? 0).toFixed(2);
  const bounceRate = fmtPct01(data?.bounceRate ?? 0);

  const deltas = data?.deltas;
  const ts = timeseries ?? [];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat
        label="Page views"
        value={pageViews}
        icon={<Eye className="h-3.5 w-3.5" />}
        iconColor="text-indigo-500"
        deltaPct={deltas?.pageViews?.changePct ?? null}
        isLoading={isLoading}
        spark={ts.map((p) => p.pageViews)}
      />
      <Stat
        label="Visits"
        value={visits}
        icon={<Users className="h-3.5 w-3.5" />}
        iconColor="text-violet-500"
        deltaPct={deltas?.visits?.changePct ?? null}
        isLoading={isLoading}
        spark={ts.map((p) => p.visits)}
      />
      <Stat
        label="Pages / visit"
        value={pagesPerVisit}
        icon={<Layers className="h-3.5 w-3.5" />}
        iconColor="text-cyan-500"
        deltaPct={deltas?.pagesPerVisit?.changePct ?? null}
        isLoading={isLoading}
        spark={ts.map((p) => (p.visits > 0 ? p.pageViews / p.visits : 0))}
      />
      <Stat
        label="Bounce rate"
        value={bounceRate}
        icon={<CornerDownLeft className="h-3.5 w-3.5" />}
        iconColor="text-amber-500"
        deltaPct={deltas?.bounceRate?.changePct ?? null}
        invertDeltaGood
        isLoading={isLoading}
      />
    </div>
  );
}
