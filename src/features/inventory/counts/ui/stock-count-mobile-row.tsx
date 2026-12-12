"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import {
  getStockCountStatusLabel,
  getStockCountStatusVariant,
} from "@/shared/lib/status-variants";
import type { StockCountListItem } from "../types/stock-count.type";
import { countOutcome, formatCountDate } from "./stock-count-columns";

/** A count on a phone: which and where, then status, items and result. */
export function StockCountMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<StockCountListItem>) {
  const c = row.original;
  const outcome = countOutcome(c);
  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(c)}
    >
      <div className="font-medium truncate">
        {c.reference} · {c.locationName ?? "Unknown"}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <Badge variant={getStockCountStatusVariant(c.status)}>
          {getStockCountStatusLabel(c.status)}
        </Badge>
        <span>
          {c.lines} item{c.lines !== 1 ? "s" : ""}
        </span>
        {outcome ? <span>· {outcome}</span> : null}
        <span>· {formatCountDate(c.createdAt)}</span>
      </div>
    </div>
  );
}
