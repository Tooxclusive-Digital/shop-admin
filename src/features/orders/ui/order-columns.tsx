"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { Order, OrderWithItems } from "../types/order.type";
import Link from "next/link";
import { ChannelBadge } from "./order-channel-badge";
import { OrderDeliveryText } from "./order-delivery-text";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function StatusBadge({ status }: { status: OrderWithItems["status"] }) {
  return (
    <Badge variant={getOrderStatusVariant(status)}>
      {getOrderStatusLabel(status)}
    </Badge>
  );
}

export function orderColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<Order>[] {
  return [
  {
    accessorKey: "orderNumber",
    header: "Order #",
    cell: ({ row }) => {
      const order = row.original;
      return (
        <Link
          href={`/sales/orders/${order.id}`}
          className="text-primary hover:underline font-medium"
        >
          {order.orderNumber}
        </Link>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "channel",
    header: "Channel",
    cell: ({ row }) => <ChannelBadge channel={row.original.channel} />,
  },
  {
    id: "delivery",
    header: "Delivery",
    cell: ({ row }) => (
      <OrderDeliveryText order={row.original} truncate className="max-w-56" />
    ),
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
        <div className="text-right">{money(amt, o.currency)}</div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Created" />,
    cell: ({ row }) =>
      row.original.createdAt
        ? new Date(row.original.createdAt).toLocaleDateString()
        : "—",
  },
  ];
}
