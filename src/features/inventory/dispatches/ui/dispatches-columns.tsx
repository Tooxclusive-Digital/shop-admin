// features/inventory/dispatches/ui/dispatches-columns.tsx
"use client";

import { useState } from "react";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { DispatchListItem, DispatchStatus } from "../hooks/use-dispatches";
import { DispatchRowActions } from "./dispatch-row-actions";
import { DispatchItemsModal } from "./dispatch-items-modal";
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

function ItemsCell({ dispatch }: { dispatch: DispatchListItem }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        className="inline-flex items-center gap-1.5 text-sm tabular-nums hover:text-primary transition-colors"
        onClick={() => setOpen(true)}
      >
        <span className="font-medium">{dispatch.itemCount ?? 0}</span>
        <span className="text-[10px] border rounded px-1.5 py-0.5 text-muted-foreground hover:border-primary hover:text-primary transition-colors">
          view
        </span>
      </button>

      <DispatchItemsModal
        open={open}
        onClose={() => setOpen(false)}
        orderId={dispatch.orderId}
        orderNumber={dispatch.orderNumber}
      />
    </>
  );
}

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
          <div className="space-y-0.5">
            <div className="font-medium">{d.orderNumber ?? d.orderId}</div>
            {d.customerName ? (
              <div className="text-xs text-muted-foreground">
                <CustomerLink customerId={d.customerId}>
                  {d.customerName}
                </CustomerLink>
              </div>
            ) : null}
            {d.shippingAddress?.city ? (
              <div className="text-xs text-muted-foreground">
                {[d.shippingAddress.city, d.shippingAddress.state]
                  .filter(Boolean)
                  .join(", ")}
              </div>
            ) : null}
          </div>
        );
      },
    },
    {
      id: "items",
      header: "Items",
      cell: ({ row }) => <ItemsCell dispatch={row.original} />,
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
    {
      id: "actions",
      header: () => <p className="text-right ml-auto pr-4">Actions</p>,
      cell: ({ row }) => <DispatchRowActions dispatch={row.original} />,
    },
  ];
}
