"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import type { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { Badge } from "@/shared/ui/badge";
import type { Order, OrderWithItems } from "../types/order.type";
import Link from "next/link";
import { ChannelBadge } from "./order-channel-badge";
import { OrderDeliveryText } from "./order-delivery-text";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { isDelivered } from "./delivered-mark";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { formatOrderDate } from "../lib/order-date";
import { orderCustomerName } from "../lib/order-customer";

function StatusBadge({ status }: { status: OrderWithItems["status"] }) {
  return (
    <Badge variant={getOrderStatusVariant(status)}>
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

// Order, date and customer lead, so a row reads "which order, when, for
// whom" before the amounts and statuses.
export function orderColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<Order>[] {
  return [
  {
    accessorKey: "orderNumber",
    header: "Order",
    cell: ({ row }) => {
      const order = row.original;
      return (
        <Link
          href={`/sales/orders/${order.id}`}
          className={ROW_LINK}
        >
          {order.orderNumber}
        </Link>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Date" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap">
        {formatOrderDate(row.original.createdAt)}
      </span>
    ),
  },
  {
    id: "customer",
    accessorFn: (o) => orderCustomerName(o) ?? "",
    header: "Customer",
    cell: ({ row }) => {
      const name = orderCustomerName(row.original);
      // customerName is only set while the customer still exists.
      const { customerId, customerName } = row.original;
      return name ? (
        <CustomerLink
          customerId={customerName ? customerId : null}
          className="block max-w-48 truncate"
        >
          {name}
        </CustomerLink>
      ) : (
        <span className="text-muted-foreground">No customer</span>
      );
    },
  },
  {
    accessorKey: "channel",
    header: "Channel",
    cell: ({ row }) => <ChannelBadge channel={row.original.channel} />,
  },
  {
    id: "total",
    accessorFn: (o) => Number(o.total ?? 0),
    header: ({ column }) => (
      <div className="flex justify-end">
        <SortableHeader column={column} title="Total" />
      </div>
    ),
    cell: ({ row }) => {
      const o = row.original;
      const amt = o.total ?? "0";
      return (
        <div className="text-right font-medium">{money(amt, o.currency)}</div>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <StatusBadge status={row.original.status} />
    ),
  },
  {
    id: "items",
    header: "Items",
    cell: ({ row }) => {
      const n = row.original.itemCount;
      if (n == null) return <span className="text-muted-foreground">—</span>;
      return (
        <span className="whitespace-nowrap">
          {n} {n === 1 ? "item" : "items"}
        </span>
      );
    },
  },
  {
    id: "delivery",
    header: "Delivery",
    cell: ({ row }) => (
      <OrderDeliveryText
        order={row.original}
        truncate
        delivered={isDelivered(row.original.status, row.original.deliveryStatus)}
        className="max-w-56"
      />
    ),
  },
  ];
}
