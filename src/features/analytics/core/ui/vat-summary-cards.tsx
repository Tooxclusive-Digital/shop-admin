"use client";

import {
  ArrowUpRight,
  ArrowDownRight,
  Receipt,
  Banknote,
  Percent,
} from "lucide-react";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Skeleton } from "@/shared/ui/skeleton";
import {
  statCardAccent,
  statCardBg,
  statCardIconTile,
} from "@/shared/lib/stat-card-accent";
import type { VatSummary } from "../../overview/types/commerce-analytics.type";

function fmtPct(p: number | null) {
  if (p === null) return "—";
  const pct = p * 100;
  const sign = pct > 0 ? "+" : "";
  if (Math.abs(pct) >= 100) return `${sign}99%+`;
  return `${sign}${pct.toFixed(1)}%`;
}

function DeltaBadge({ changePct }: { changePct: number | null }) {
  if (changePct === null)
    return <span className="text-xs text-muted-foreground">—</span>;

  const isZero = changePct === 0;
  // More VAT means more sales, so up is neutral-to-good here — but VAT is a
  // liability, so it is not coloured as a win. Muted either way.
  return (
    <div className="flex items-center gap-0.5 text-[10px] font-semibold text-muted-foreground">
      {!isZero &&
        (changePct > 0 ? (
          <ArrowUpRight className="h-3 w-3" />
        ) : (
          <ArrowDownRight className="h-3 w-3" />
        ))}
      {fmtPct(changePct)}
    </div>
  );
}

function fmtRate(rateBps: number) {
  if (!rateBps) return "0%";
  const pct = rateBps / 100;
  return `${Number.isInteger(pct) ? pct : pct.toFixed(2)}%`;
}

export function VatSummaryCards({
  data,
  isLoading,
}: {
  data?: VatSummary;
  isLoading?: boolean;
}) {
  const { fromMinor, compact } = useFormatMoney();

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[110px] w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  const cards = [
    {
      label: "VAT Collected",
      value: compact(data.vatAmountMinor / 100, data.currency),
      exact: fromMinor(data.vatAmountMinor, data.currency),
      icon: <Receipt className="h-4 w-4" />,
      iconColor: "text-emerald-500",
      delta: data.deltas.vatAmountMinor.changePct,
    },
    {
      label: "Net of VAT",
      value: compact(data.netAmountMinor / 100, data.currency),
      exact: fromMinor(data.netAmountMinor, data.currency),
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-blue-500",
      delta: null,
    },
    {
      label: "Invoiced Total",
      value: compact(data.grossAmountMinor / 100, data.currency),
      exact: fromMinor(data.grossAmountMinor, data.currency),
      icon: <Banknote className="h-4 w-4" />,
      iconColor: "text-violet-500",
      delta: null,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map((c) => (
          <div
            key={c.label}
            className="flex min-h-[110px] flex-col justify-between rounded-xl border p-4"
            style={statCardBg(statCardAccent(c.iconColor))}
          >
            <div className="flex items-center justify-between">
              <span className="truncate pr-2 text-[11px] font-medium text-muted-foreground">
                {c.label}
              </span>
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
                style={statCardIconTile(statCardAccent(c.iconColor))}
              >
                {c.icon}
              </span>
            </div>
            <div>
              <div className="flex items-end justify-between gap-1">
                <span
                  className="min-w-0 truncate text-[15px] font-bold text-foreground"
                  title={c.exact}
                >
                  {c.value}
                </span>
                {c.delta !== null ? <DeltaBadge changePct={c.delta} /> : null}
              </div>
              <div className="mt-1 truncate text-[10px] text-muted-foreground">
                on {new Intl.NumberFormat().format(data.invoiceCount)} issued
                invoice{data.invoiceCount === 1 ? "" : "s"}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border">
        <div className="border-b px-4 py-3">
          <h4 className="text-sm font-semibold">Breakdown by rate</h4>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Taxable base and VAT per rate, from issued invoice lines
          </p>
        </div>

        {data.byRate.length === 0 ? (
          <div className="p-6 text-center text-sm text-muted-foreground">
            No invoiced lines in this period
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2 font-medium">Tax</th>
                  <th className="px-4 py-2 font-medium">Rate</th>
                  <th className="px-4 py-2 text-right font-medium">
                    Taxable base
                  </th>
                  <th className="px-4 py-2 text-right font-medium">VAT</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {data.byRate.map((r) => (
                  <tr key={`${r.taxName}-${r.rateBps}`}>
                    <td className="px-4 py-2.5 font-medium">{r.taxName}</td>
                    <td className="px-4 py-2.5">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Percent className="h-3 w-3" />
                        {fmtRate(r.rateBps)}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {fromMinor(r.taxableBaseMinor, data.currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                      {fromMinor(r.taxMinor, data.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
