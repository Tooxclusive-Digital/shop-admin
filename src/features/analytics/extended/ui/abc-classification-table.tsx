// src/features/analytics/extended/ui/abc-classification-table.tsx
"use client";

import { useRouter } from "next/navigation";
import { ChartColumn } from "lucide-react";
import { opensRow } from "@/shared/lib/row-click";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { ProductAbcRow, AbcTier } from "../types/extended-analytics.type";
import { PanelEmpty } from "@/features/analytics/core/ui/analytics-panel";

// The tier as a plain letter, weighted by importance, instead of a
// green / amber / red pill per row: three extra colours for a column
// whose meaning is already in its letter.
function TierBadge({ tier }: { tier: AbcTier }) {
  return (
    <span
      className={
        tier === "A"
          ? "font-semibold text-foreground"
          : tier === "B"
            ? "font-medium text-muted-foreground"
            : "text-muted-foreground/60"
      }
    >
      {tier}
    </span>
  );
}

function RevenueBar({ share }: { share: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-chart-1"
          style={{ width: `${Math.min(share * 100, 100)}%` }}
        />
      </div>
      <span className="text-xs text-muted-foreground tabular-nums">
        {(share * 100).toFixed(1)}%
      </span>
    </div>
  );
}

export function AbcClassificationTable({
  data,
  isLoading,
}: {
  data?: ProductAbcRow[];
  isLoading: boolean;
}) {
  const router = useRouter();
  const { money } = useFormatMoney();

  if (isLoading) {
    return (
      <div className="space-y-2 py-2">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-10 rounded-lg bg-muted/30 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!data?.length) {
    return (
      <PanelEmpty icon={<ChartColumn />}>
        No product data for this period.
      </PanelEmpty>
    );
  }

  return (
    // Sits flush inside an AnalyticsPanel, which draws the border.
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b">
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-left text-xs font-medium text-muted-foreground">
              Tier
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-left text-xs font-medium text-muted-foreground">
              Product
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-right text-xs font-medium text-muted-foreground">
              Units
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-right text-xs font-medium text-muted-foreground">
              Revenue
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-left text-xs font-medium text-muted-foreground">
              Share
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.map((r, i) => (
            <tr
              key={`${r.productId}-${r.variantId}-${i}`}
              className="cursor-pointer hover:bg-muted/20"
              onClick={(e) =>
                opensRow(e) && router.push(`/products/${r.productId}`)
              }
            >
              <td className="px-3 py-2.5 first:pl-0 last:pr-0">
                <TierBadge tier={r.tier} />
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0">
                <div className="font-medium truncate max-w-[200px]">
                  {r.productName ?? "—"}
                </div>
                {r.variantTitle && (
                  <div className="text-xs text-muted-foreground">
                    {r.variantTitle}
                  </div>
                )}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0 text-right tabular-nums">
                {new Intl.NumberFormat().format(r.quantity)}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0 text-right tabular-nums font-medium">
                {money(r.revenueMinor)}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0">
                <RevenueBar share={r.revenueShare} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
