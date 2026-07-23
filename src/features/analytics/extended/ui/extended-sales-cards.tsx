"use client";

import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Banknote, Percent, Tag, AlertCircle, ShoppingBag } from "lucide-react";
import { fmtCompactMajor } from "@/shared/utils/format-to-naira";
import type {
  Delta,
  ExtendedSalesCards,
} from "../types/extended-analytics.type";

function fmtPct(p: number | null) {
  if (p === null) return "—";
  const pct = p * 100;
  const sign = pct > 0 ? "+" : "";
  if (Math.abs(pct) >= 100) return `${sign}99%+`;
  return `${sign}${pct.toFixed(1)}%`;
}

function DeltaBadge({
  delta,
  invertGood,
}: {
  delta: Delta;
  invertGood?: boolean;
}) {
  const pct = delta.changePct;
  if (pct === null)
    return <span className="text-xs text-muted-foreground">—</span>;

  const good = invertGood ? pct < 0 : pct > 0;
  const isZero = pct === 0;
  const cls = isZero
    ? "text-muted-foreground"
    : good
      ? "text-emerald-600"
      : "text-red-600";

  return (
    <div
      className={`flex items-center gap-0.5 text-[10px] font-semibold ${cls}`}
    >
      {!isZero &&
        (good ? (
          <ArrowUpRight className="w-3 h-3" />
        ) : (
          <ArrowDownRight className="w-3 h-3" />
        ))}
      {fmtPct(pct)}
    </div>
  );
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
  return (
    <div className="rounded-xl border bg-card p-4 min-h-[110px] flex flex-col justify-between">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-muted-foreground truncate pr-2">
          {label}
        </span>
        <span className={`${iconColor} shrink-0`}>{icon}</span>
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
      value: fmtCompactMajor(data.grossSalesMinor.current / 100, "NGN"),
      delta: data.grossSalesMinor,
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-violet-500",
      prevLabel: fmtCompactMajor(data.grossSalesMinor.previous / 100, "NGN"),
    },
    {
      label: "Net Sales",
      value: fmtCompactMajor(data.netSalesMinor.current / 100, "NGN"),
      delta: data.netSalesMinor,
      icon: <ShoppingBag className="h-4 w-4" />,
      iconColor: "text-blue-500",
      prevLabel: fmtCompactMajor(data.netSalesMinor.previous / 100, "NGN"),
    },
    {
      label: "Avg Order Value",
      value: fmtCompactMajor(data.aov.current / 100, "NGN"),
      delta: data.aov,
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-cyan-500",
      prevLabel: fmtCompactMajor(data.aov.previous / 100, "NGN"),
    },
    {
      label: "Discounts",
      value: fmtCompactMajor(data.discountTotalMinor.current / 100, "NGN"),
      delta: data.discountTotalMinor,
      icon: <Tag className="h-4 w-4" />,
      iconColor: "text-amber-500",
      invertGood: true,
      prevLabel: fmtCompactMajor(data.discountTotalMinor.previous / 100, "NGN"),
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
