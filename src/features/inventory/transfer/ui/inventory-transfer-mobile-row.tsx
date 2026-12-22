"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
} from "@/shared/lib/status-variants";
import { formatOrderDate } from "@/features/orders/lib/order-date";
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
  const units = t.totalQuantity ?? 0;
  const between =
    !!t.fromStoreId && !!t.toStoreId && t.fromStoreId !== t.toStoreId;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(t))}
      title={
        <>
          {t.fromLocationName ?? "Unknown"}
          {between ? ` (${t.fromStoreName})` : ""} →{" "}
          {t.toLocationName ?? "Unknown"}
          {between ? ` (${t.toStoreName})` : ""}
        </>
      }
      lines={[
        <span key="status" className="flex items-center gap-2">
          <Badge variant={getTransferStatusVariant(t.status)}>
            {getTransferStatusLabel(t.status)}
          </Badge>
          <span className="truncate">
            {facts(
              `${t.itemsCount} item${t.itemsCount !== 1 ? "s" : ""}`,
              `${units} unit${units !== 1 ? "s" : ""}`,
            )}
          </span>
        </span>,
        t.createdAt && formatOrderDate(t.createdAt),
      ]}
      // Nothing when there's no next step for this person.
      actions={<TransferNextStep transfer={t} />}
    />
  );
}
