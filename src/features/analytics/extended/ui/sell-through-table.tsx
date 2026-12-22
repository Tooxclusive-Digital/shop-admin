// src/features/analytics/extended/ui/sell-through-table.tsx
"use client";

import { useRouter } from "next/navigation";
import { Boxes } from "lucide-react";
import { cn } from "@/lib/utils";
import { opensRow } from "@/shared/lib/row-click";
import type { SellThroughRow } from "../types/extended-analytics.type";
import { PanelEmpty } from "@/features/analytics/core/ui/analytics-panel";

function SellThroughBar({ rate }: { rate: number }) {
  const pct = Math.min(rate * 100, 100);

  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
        <div
          // One bar in the data blue, matching the ABC table, rather
          // than a traffic light per row.
          className="h-full rounded-full bg-chart-1"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-muted-foreground">
        {pct.toFixed(0)}%
      </span>
    </div>
  );
}

export function SellThroughTable({
  data,
  isLoading,
}: {
  data?: SellThroughRow[];
  isLoading: boolean;
}) {
  const router = useRouter();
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
      <PanelEmpty icon={<Boxes />}>
        No inventory data for this period.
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
              Product
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-left text-xs font-medium text-muted-foreground">
              SKU
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-right text-xs font-medium text-muted-foreground">
              Sold
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-right text-xs font-medium text-muted-foreground">
              Available
            </th>
            <th className="px-3 py-2.5 first:pl-0 last:pr-0 text-left text-xs font-medium text-muted-foreground">
              Sell-through
            </th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {data.map((r, i) => (
            <tr
              key={`${r.variantId}-${i}`}
              className={cn(
                "hover:bg-muted/20",
                r.productId && "cursor-pointer",
              )}
              onClick={(e) =>
                r.productId &&
                opensRow(e) &&
                router.push(`/products/${r.productId}`)
              }
            >
              <td className="px-3 py-2.5 first:pl-0 last:pr-0">
                <div className="font-medium truncate max-w-[180px]">
                  {r.productName ?? "—"}
                </div>
                {r.variantTitle && (
                  <div className="text-xs text-muted-foreground">
                    {r.variantTitle}
                  </div>
                )}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0 text-xs text-muted-foreground">
                {r.sku ?? "—"}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0 text-right tabular-nums">
                {new Intl.NumberFormat().format(r.unitsSold)}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0 text-right tabular-nums">
                {new Intl.NumberFormat().format(r.unitsAvailable)}
              </td>
              <td className="px-3 py-2.5 first:pl-0 last:pr-0">
                <SellThroughBar rate={r.sellThroughRate} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
