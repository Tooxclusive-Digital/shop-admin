"use client";

import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Order, OrderWithItems } from "../types/order.type";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { ChannelBadge } from "./order-channel-badge";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { DeliveredMark, isDelivered } from "./delivered-mark";
import { formatOrderDate } from "../lib/order-date";
import { orderCustomerName } from "../lib/order-customer";

function StatusBadge({ status }: { status: OrderWithItems["status"] }) {
  return (
    <Badge variant={getOrderStatusVariant(status)}>
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

export function OrdersMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Order>) {
  const o = row.original;
  const { money } = useFormatMoney();

  const name = orderCustomerName(o);

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(o))}
      title={
        name ?? (
          <span className="font-normal text-muted-foreground">No customer</span>
        )
      }
      lines={[
        <span key="order" className="flex min-w-0 items-center gap-1.5">
          <ChannelBadge channel={o.channel} className="shrink-0 text-[13px]" />
          <Link
            href={`/sales/orders/${o.id}`}
            className="truncate"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            {o.orderNumber}
          </Link>
        </span>,
        formatOrderDate(o.createdAt),
      ]}
      amount={money(o.total ?? "0", o.currency)}
      status={
        <>
          <StatusBadge status={o.status} />
          {isDelivered(o.status, o.deliveryStatus) && <DeliveredMark />}
        </>
      }
    />
  );
}
