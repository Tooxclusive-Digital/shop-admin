"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import type { DispatchListItem } from "../hooks/use-dispatches";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  getDispatchStatusLabel,
  getDispatchStatusVariant,
} from "@/shared/lib/status-variants";

/**
 * A dispatch on a phone: who it goes to, the order and when it was
 * requested, then its total and status. Everything else, Confirm dispatch
 * included, is on its page.
 */
export function DispatchMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<DispatchListItem>) {
  const d = row.original;
  const { money } = useFormatMoney();
  const items = d.itemCount ?? 0;
  const order = d.orderNumber ?? d.orderId;
  const requested = d.createdAt ? formatOrderDate(d.createdAt) : null;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(d))}
      title={d.customerName || order}
      lines={[
        facts(
          d.customerName && order,
          `${items} item${items !== 1 ? "s" : ""}`,
        ),
        requested,
      ]}
      amount={d.total ? money(d.total, d.currency) : null}
      status={
        <Badge variant={getDispatchStatusVariant(d.status)}>
          {getDispatchStatusLabel(d.status)}
        </Badge>
      }
    />
  );
}
