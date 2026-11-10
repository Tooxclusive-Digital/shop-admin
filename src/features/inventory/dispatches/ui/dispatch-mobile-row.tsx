"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import type { DispatchListItem } from "../hooks/use-dispatches";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  getDispatchStatusLabel,
  getDispatchStatusVariant,
} from "@/shared/lib/status-variants";

/**
 * A dispatch on a phone: the order and its total, then status, items and
 * when it was requested. Everything else, Confirm dispatch included, is
 * on its page.
 */
export function DispatchMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<DispatchListItem>) {
  const d = row.original;
  const { money } = useFormatMoney();
  const items = d.itemCount ?? 0;
  const requested = d.createdAt
    ? new Date(d.createdAt).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  return (
    <div
      className={onRowClick ? "cursor-pointer p-4 active:bg-muted/40" : "p-4"}
      onClick={() => onRowClick?.(d)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="font-medium">{d.orderNumber ?? d.orderId}</div>
        {d.total ? (
          <div className="text-sm font-medium tabular-nums">
            {money(d.total, d.currency)}
          </div>
        ) : null}
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
        <Badge variant={getDispatchStatusVariant(d.status)}>
          {getDispatchStatusLabel(d.status)}
        </Badge>
        <span>
          {items} item{items !== 1 ? "s" : ""}
        </span>
        {requested ? <span>· {requested}</span> : null}
      </div>
    </div>
  );
}
