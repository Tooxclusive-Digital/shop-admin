"use client";

import { useFormatMoney } from "@/shared/utils/format-money";
import type { StockCountDetail } from "../types/stock-count.type";
import { signed } from "./stock-count-columns";

function variantLabel(title: string | null) {
  return title && title !== "Default Title" ? title : null;
}

/**
 * A count that's been applied or cancelled, or an open one for someone
 * who can only look: each counted item against what the system had (or
 * has now, while open). Differences first, biggest first.
 */
export function CountResult({ count }: { count: StockCountDetail }) {
  const { money } = useFormatMoney();
  const applied = count.status === "completed";

  const lines = count.lines
    .map((l) => {
      const had = applied ? (l.expected ?? l.counted) : l.onHand;
      const diff = l.counted - had;
      return {
        ...l,
        had,
        diff,
        value: applied && l.unitCost != null ? diff * l.unitCost : null,
      };
    })
    .sort(
      (a, b) =>
        Math.abs(b.diff) - Math.abs(a.diff) ||
        (a.productName ?? "").localeCompare(b.productName ?? ""),
    );

  const off = lines.filter((l) => l.diff !== 0);
  const net = off.reduce((s, l) => s + l.diff, 0);
  const value = off.reduce((s, l) => s + (l.value ?? 0), 0);

  if (!lines.length) {
    return (
      <p className="rounded-lg border px-4 py-6 text-center text-sm text-muted-foreground">
        Nothing was counted.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground tabular-nums">
        {lines.length} item{lines.length === 1 ? "" : "s"} counted
        {" · "}
        {off.length === 0
          ? applied
            ? "all matched"
            : "all match so far"
          : `${off.length} different, ${signed(net)} unit${Math.abs(net) === 1 ? "" : "s"} overall`}
        {applied && off.length > 0 ? ` · ${money(value)} at cost` : ""}
        {count.status === "cancelled" ? " · stock wasn't changed" : ""}
      </p>

      <div className="divide-y rounded-lg border">
        <div className="hidden gap-3 px-4 py-2 text-xs text-muted-foreground sm:flex">
          <div className="flex-1">Item</div>
          <div className="w-24 text-right">
            {applied ? "System had" : "System has"}
          </div>
          <div className="w-20 text-right">Counted</div>
          <div className="w-20 text-right">Difference</div>
          {applied && <div className="w-28 text-right">At cost</div>}
        </div>
        {lines.map((l) => {
          const variant = variantLabel(l.variantTitle);
          return (
            <div
              key={l.productVariantId}
              className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-center sm:gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium wrap-break-word">
                  {l.productName ?? "Deleted product"}
                  {variant ? (
                    <span className="text-muted-foreground"> · {variant}</span>
                  ) : null}
                </div>
                {l.sku && (
                  <div className="text-xs text-muted-foreground">{l.sku}</div>
                )}
              </div>
              <div className="flex gap-3 text-sm tabular-nums">
                <div className="sm:w-24 sm:text-right">
                  <span className="text-xs text-muted-foreground sm:hidden">
                    {applied ? "Had " : "Has "}
                  </span>
                  {l.had}
                </div>
                <div className="sm:w-20 sm:text-right">
                  <span className="text-xs text-muted-foreground sm:hidden">
                    Counted{" "}
                  </span>
                  {l.counted}
                </div>
                <div
                  className={`sm:w-20 sm:text-right ${l.diff === 0 ? "text-muted-foreground" : "font-medium"}`}
                >
                  {signed(l.diff)}
                </div>
                {applied && (
                  <div className="text-muted-foreground sm:w-28 sm:text-right">
                    {l.value == null || l.diff === 0 ? "" : money(l.value)}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
