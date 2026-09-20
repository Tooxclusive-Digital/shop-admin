"use client";

import { Banknote, Percent, Tag, AlertCircle, ShoppingBag } from "lucide-react";
import { useFormatMoney } from "@/shared/utils/format-money";
import { TrendBadge } from "@/shared/ui/trend-badge";
import {
  statCardAccent,
  statCardBg,
  statCardIconTile,
} from "@/shared/lib/stat-card-accent";
import type {
  Delta,
  ExtendedSalesCards,
} from "../types/extended-analytics.type";

function DeltaBadge({
  delta,
  invertGood,
}: {
  delta: Delta;
  invertGood?: boolean;
}) {
  return <TrendBadge pct={delta.changePct} invertGood={invertGood} size="sm" />;
}

type CardConfig = {
  label: string;
  value: string;
  delta: Delta;
  icon: React.ReactNode;
  iconColor: string;
  invertGood?: boolean;
  prevLabel: string;
};

function Card({
  label,
  value,
  delta,
  icon,
  iconColor,
  invertGood,
  prevLabel,
}: CardConfig) {
  const accent = statCardAccent(iconColor);

  return (
    <div
      className="rounded-xl border p-4 min-h-[110px] flex flex-col justify-between"
      style={statCardBg(accent)}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground truncate pr-2">
          {label}
        </span>
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
          style={statCardIconTile(accent)}
        >
          {icon}
        </span>
      </div>
      <div>
        <div className="flex items-end justify-between gap-1">
          <span
            className="min-w-0 text-[16px] font-bold truncate text-foreground"
            title={value}
          >
            {value}
          </span>
          <DeltaBadge delta={delta} invertGood={invertGood} />
        </div>
        <div
          className="text-[10px] text-muted-foreground mt-1 truncate"
          title={`vs ${prevLabel} prev period`}
        >
          vs {prevLabel} prev period
        </div>
      </div>
    </div>
  );
}

export function ExtendedSalesCards({
  data,
  isLoading,
}: {
  data?: ExtendedSalesCards;
  isLoading: boolean;
}) {
  const { compactFromMinor } = useFormatMoney();

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="min-h-[110px] rounded-xl border bg-card animate-pulse"
          />
        ))}
      </div>
    );
  }

  const cards: CardConfig[] = [
    {
      label: "Gross Sales",
      value: compactFromMinor(data.grossSalesMinor.current),
      delta: data.grossSalesMinor,
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-violet-500",
      prevLabel: compactFromMinor(data.grossSalesMinor.previous),
    },
    {
      label: "Net Sales",
      value: compactFromMinor(data.netSalesMinor.current),
      delta: data.netSalesMinor,
      icon: <ShoppingBag className="h-4 w-4" />,
      iconColor: "text-blue-500",
      prevLabel: compactFromMinor(data.netSalesMinor.previous),
    },
    {
      label: "Avg Order Value",
      value: compactFromMinor(data.aov.current),
      delta: data.aov,
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-cyan-500",
      prevLabel: compactFromMinor(data.aov.previous),
    },
    {
      label: "Discounts",
      value: compactFromMinor(data.discountTotalMinor.current),
      delta: data.discountTotalMinor,
      icon: <Tag className="h-4 w-4" />,
      iconColor: "text-amber-500",
      invertGood: true,
      prevLabel: compactFromMinor(data.discountTotalMinor.previous),
    },
    {
      label: "Refunded Orders",
      value: new Intl.NumberFormat().format(data.refundedOrdersCount.current),
      delta: data.refundedOrdersCount,
      icon: <AlertCircle className="h-4 w-4" />,
      iconColor: "text-rose-500",
      invertGood: true,
      prevLabel: new Intl.NumberFormat().format(
        data.refundedOrdersCount.previous,
      ),
    },
    {
      label: "Refund Rate",
      value: `${(data.refundRate.current * 100).toFixed(1)}%`,
      delta: data.refundRate,
      icon: <Percent className="h-4 w-4" />,
      iconColor: "text-pink-500",
      invertGood: true,
      prevLabel: `${(data.refundRate.previous * 100).toFixed(1)}%`,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {cards.map((c) => (
        <Card key={c.label} {...c} />
      ))}
    </div>
  );
}
