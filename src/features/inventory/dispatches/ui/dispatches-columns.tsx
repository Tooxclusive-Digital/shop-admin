"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { DispatchListItem, DispatchStatus } from "../hooks/use-dispatches";
import {
  getDispatchStatusLabel,
  getDispatchStatusVariant,
} from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function StatusBadge({ status }: { status: DispatchStatus }) {
  return (
    <Badge variant={getDispatchStatusVariant(status)}>
      {getDispatchStatusLabel(status)}
    </Badge>
  );
}

/** One line per dispatch: who it's for, where it goes and Confirm
 *  dispatch are on its page, which the row opens. */
export function dispatchesColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<DispatchListItem>[] {
  return [
    {
      id: "order",
      header: "Order",
      cell: ({ row }) => {
        const d = row.original;
        return (
          <span className="font-medium">{d.orderNumber ?? d.orderId}</span>
        );
      },
    },
    {
      id: "items",
      header: "Items",
      cell: ({ row }) => (
        <span className="tabular-nums">{row.original.itemCount ?? 0}</span>
      ),
    },
    {
      id: "total",
      accessorFn: (d) => Number(d.total ?? 0),
      header: ({ column }) => <SortableHeader column={column} title="Total" />,
      cell: ({ row }) => {
        const d = row.original;
        if (!d.total) return <span className="text-muted-foreground">—</span>;
        return (
          <span className="tabular-nums font-medium">
            {money(d.total, d.currency)}
          </span>
        );
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => <SortableHeader column={column} title="Status" />,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "origin",
      header: "Origin",
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.originLocationName ?? "—"}
        </span>
      ),
    },
    {
      id: "requested",
      accessorFn: (d) => d.createdAt ?? "",
      header: ({ column }) => (
        <SortableHeader column={column} title="Requested" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.createdAt
            ? new Date(row.original.createdAt).toLocaleString()
            : "—"}
        </span>
      ),
    },
    {
      id: "dispatched",
      accessorFn: (d) => d.dispatchedAt ?? "",
      header: ({ column }) => (
        <SortableHeader column={column} title="Dispatched At" />
      ),
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.dispatchedAt
            ? new Date(row.original.dispatchedAt).toLocaleString()
            : "—"}
        </span>
      ),
    },
    {
      id: "search",
      accessorFn: (d) =>
        [
          d.orderId,
          d.orderNumber ?? "",
          d.customerName ?? "",
          d.note ?? "",
          d.shippingAddress?.city ?? "",
          d.shippingAddress?.state ?? "",
        ]
          .join(" ")
          .toLowerCase(),
      header: () => null,
      cell: () => null,
      enableSorting: false,
    },
  ];
}
