"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { Order, OrderWithItems } from "../types/order.type";
import { formatMoneyNGN } from "@/shared/utils/format-to-naira";
import Link from "next/link";
import { ChannelBadge } from "./order-channel-badge";

function StatusBadge({ status }: { status: OrderWithItems["status"] }) {
  if (status === "paid") return <Badge variant="success">Paid</Badge>;
  if (status === "fulfilled") return <Badge variant="success">Fulfilled</Badge>;
  if (status === "awaiting_dispatch")
    return <Badge variant="info">Awaiting Dispatch</Badge>;
  if (status === "lay_buy") return <Badge variant="warning">Lay-buy</Badge>;
  if (status === "pending_payment")
    return <Badge variant="warning">Pending Payment</Badge>;
  if (status === "pending_whatsapp")
    return <Badge variant="warning">Pending WhatsApp</Badge>;
  if (status === "draft") return <Badge variant="muted">Draft</Badge>;
  if (status === "refunded") return <Badge variant="danger">Refunded</Badge>;
  if (status === "cancelled") return <Badge variant="danger">Cancelled</Badge>;
  return <Badge variant="muted">On hold</Badge>;
}

export const orderColumns: ColumnDef<Order>[] = [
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
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "channel",
    header: "Channel",
    cell: ({ row }) => <ChannelBadge channel={row.original.channel} />,
  },
  {
    accessorKey: "deliveryMethodType",
    header: "Delivery",
    cell: ({ row }) => row.original.deliveryMethodType ?? "—",
  },
  {
    accessorKey: "shippingMethodLabel",
    header: "Method",
    cell: ({ row }) => row.original.shippingMethodLabel ?? "—",
  },
  {
    accessorKey: "total",
    header: () => <div className="text-right">Total</div>,
    cell: ({ row }) => {
      const o = row.original;
      const amt = o.total ?? "0";
      return (
        <div className="text-right">{formatMoneyNGN(amt, o.currency)}</div>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) =>
      row.original.createdAt
        ? new Date(row.original.createdAt).toLocaleDateString()
        : "—",
  },
];
