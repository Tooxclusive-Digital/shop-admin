"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import {
  getStockCountStatusLabel,
  getStockCountStatusVariant,
} from "@/shared/lib/status-variants";
import type { StockCountListItem } from "../types/stock-count.type";
import { countOutcome, formatCountDate } from "./stock-count-columns";

/** A count on a phone: which and where, items and result, date; status. */
export function StockCountMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<StockCountListItem>) {
  const c = row.original;
  const outcome = countOutcome(c);
  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(c))}
      title={facts(c.reference, c.locationName ?? "Unknown")}
      lines={[
        facts(`${c.lines} item${c.lines !== 1 ? "s" : ""}`, outcome),
        formatCountDate(c.createdAt),
      ]}
      status={
        <Badge variant={getStockCountStatusVariant(c.status)}>
          {getStockCountStatusLabel(c.status)}
        </Badge>
      }
    />
  );
}
