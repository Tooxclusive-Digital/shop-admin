"use client";

import Link from "next/link";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Order, OrderWithItems } from "../types/order.type";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Badge } from "@/shared/ui/badge";
import { ChannelBadge } from "./order-channel-badge";
import { OrderDeliveryText } from "./order-delivery-text";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { DeliveredMark, isDelivered } from "./delivered-mark";
import { formatOrderDate } from "../lib/order-date";
import { orderCustomerName } from "../lib/order-customer";

function StatusBadge({
  status,
  deliveryStatus,
}: {
  status: OrderWithItems["status"];
  deliveryStatus?: string | null;
}) {
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Badge variant={getOrderStatusVariant(status)}>
        {getOrderStatusLabel(status)}
      </Badge>
      {isDelivered(status, deliveryStatus) && <DeliveredMark />}
    </span>
  );
}

export function OrdersMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Order>) {
  const o = row.original;
  const { money } = useFormatMoney();

  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(o)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/sales/orders/${o.id}`}
            className="font-medium text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            Order #{o.orderNumber}
          </Link>

          <div className="mt-1 text-xs text-muted-foreground">
            {formatOrderDate(o.createdAt)}
          </div>
        </div>

        <div className="shrink-0">
          <StatusBadge status={o.status} deliveryStatus={o.deliveryStatus} />
        </div>
      </div>

      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Customer</span>
          {orderCustomerName(o) ? (
            <CustomerLink
              customerId={o.customerName ? o.customerId : null}
              className="min-w-0 truncate text-sm font-medium"
            >
              {orderCustomerName(o)}
            </CustomerLink>
          ) : (
            <span className="text-sm text-muted-foreground">No customer</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-sm font-medium">
            {money(o.total ?? "0", o.currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Channel</span>
          <ChannelBadge channel={o.channel} className="text-sm font-medium" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Delivery</span>
          <OrderDeliveryText
            order={o}
            truncate
            className="min-w-0 text-sm font-medium"
          />
        </div>
      </div>
    </div>
  );
}
