"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
} from "@/shared/lib/status-variants";
import type { TransferListItem } from "../types/transfer.type";
import { TransferNextStep } from "./transfer-step-actions";

/**
 * A transfer on a phone: where it goes and when, then status and counts
 * on one line. The products are on the transfer's page.
 */
export function InventoryTransferMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<TransferListItem>) {
  const t = row.original;
  const created = t.createdAt
    ? new Date(t.createdAt).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;
  const units = t.totalQuantity ?? 0;
  const between =
    !!t.fromStoreId && !!t.toStoreId && t.fromStoreId !== t.toStoreId;

  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(t)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">
            {t.fromLocationName ?? "Unknown"}
            {between ? ` (${t.fromStoreName})` : ""} →{" "}
            {t.toLocationName ?? "Unknown"}
            {between ? ` (${t.toStoreName})` : ""}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
            <Badge variant={getTransferStatusVariant(t.status)}>
              {getTransferStatusLabel(t.status)}
            </Badge>
            <span>
              {t.itemsCount} item{t.itemsCount !== 1 ? "s" : ""} · {units} unit
              {units !== 1 ? "s" : ""}
            </span>
            {created ? <span>· {created}</span> : null}
          </div>
        </div>

        <div
          className="shrink-0"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <TransferNextStep transfer={t} />
        </div>
      </div>
    </div>
  );
}
