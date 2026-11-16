"use client";

import * as React from "react";
import { Target, ShoppingCart, Truck, PauseCircle } from "lucide-react";
import { useFormatMoney } from "@/shared/utils/format-money";
import { TrendBadge } from "@/shared/ui/trend-badge";
import {
  statCardAccent,
  statCardBg,
  statCardIconTile,
} from "@/shared/lib/stat-card-accent";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

function Stat({
  label,
  value,
  icon,
  iconColor,
  deltaPct,
  invertDeltaGood,
  isLoading,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  iconColor: string;
  deltaPct: number | null;
  invertDeltaGood?: boolean;
  isLoading?: boolean;
}) {
  const accent = statCardAccent(iconColor);

  return (
    <div
      className="rounded-xl border p-4 min-h-[110px] flex flex-col justify-between"
      style={statCardBg(accent)}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className="flex h-9 w-9 items-center justify-center rounded-full"
          style={statCardIconTile(accent)}
        >
          {icon}
        </span>
      </div>
      <div className="flex items-end justify-between">
        <div className="text-lg font-bold text-foreground">
          {isLoading ? "" : value}
        </div>
        {!isLoading && (
          <TrendBadge pct={deltaPct} invertGood={invertDeltaGood} size="sm" />
        )}
      </div>
    </div>
  );
}

type GrossCardsData = {
  grossSalesMinor?: number | null;
  fulfilledOrders?: number | null;
  onHoldOrders?: number | null;
  totalOrders?: number | null;
  currency?: string | null;
  deltas?: {
    grossSalesMinor?: { changePct?: number | null } | null;
    fulfilledOrders?: { changePct?: number | null } | null;
    onHoldOrders?: { changePct?: number | null } | null;
    totalOrders?: { changePct?: number | null } | null;
  } | null;
};

export function CommerceGrossSalesCards({
  data,
  isLoading,
}: {
  hasRangeSelector?: boolean;
  data?: GrossCardsData | null;
  isLoading?: boolean;
}) {
  const d = data;
  const { compactFromMinor } = useFormatMoney();

  if (isLoading || !d) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="min-h-[110px] rounded-xl border bg-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Stat
        label="Gross sales"
        value={compactFromMinor(
          (d.grossSalesMinor ?? 0) as number,
          d.currency ?? undefined,
        )}
        icon={<Target className="h-4 w-4" />}
        iconColor="text-emerald-500"
        deltaPct={d.deltas?.grossSalesMinor?.changePct ?? null}
      />
      <Stat
        label="Orders fulfilled"
        value={fmtInt((d.fulfilledOrders ?? 0) as number)}
        icon={<Truck className="h-4 w-4" />}
        iconColor="text-indigo-500"
        deltaPct={d.deltas?.fulfilledOrders?.changePct ?? null}
      />
      <Stat
        label="Orders on hold"
        value={fmtInt((d.onHoldOrders ?? 0) as number)}
        icon={<PauseCircle className="h-4 w-4" />}
        iconColor="text-amber-500"
        deltaPct={d.deltas?.onHoldOrders?.changePct ?? null}
        invertDeltaGood
      />
      <Stat
        label="Total orders"
        value={fmtInt((d.totalOrders ?? 0) as number)}
        icon={<ShoppingCart className="h-4 w-4" />}
        iconColor="text-violet-500"
        deltaPct={d.deltas?.totalOrders?.changePct ?? null}
      />
    </div>
  );
}
