"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { TransferListItem } from "../types/transfer.type";
import { TransferNextStep } from "./transfer-step-actions";
import {
  getTransferStatusLabel,
  getTransferStatusVariant,
} from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function StatusBadge({ status }: { status: TransferListItem["status"] }) {
  return (
    <Badge variant={getTransferStatusVariant(status)}>
      {getTransferStatusLabel(status)}
    </Badge>
  );
}

/** "10 Nov 2026, 14:02": one short line, so rows stay one line tall. */
function formatCreated(ts?: string | null) {
  if (!ts) return "—";
  const d = new Date(ts);
  return Number.isNaN(d.getTime())
    ? "—"
    : d.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

/** Between two stores of the company. */
function crossStore(t: TransferListItem) {
  return !!t.fromStoreId && !!t.toStoreId && t.fromStoreId !== t.toStoreId;
}

/** A location, with its store beside it when the transfer is between stores. */
function Place({
  name,
  store,
}: {
  name: string | null;
  store?: string | null;
}) {
  return (
    <span className="font-medium">
      {name ?? "Unknown"}
      {store ? (
        <span className="ml-1.5 text-xs font-normal text-muted-foreground">
          {store}
        </span>
      ) : null}
    </span>
  );
}

export const transfersColumns: ColumnDef<TransferListItem>[] = [
  {
    id: "from",
    accessorFn: (t) => (t.fromLocationName ?? "").toLowerCase(),
    header: ({ column }) => <SortableHeader column={column} title="From" />,
    cell: ({ row }) => (
      <Place
        name={row.original.fromLocationName}
        store={crossStore(row.original) ? row.original.fromStoreName : null}
      />
    ),
  },
  {
    id: "to",
    accessorFn: (t) => (t.toLocationName ?? "").toLowerCase(),
    header: ({ column }) => <SortableHeader column={column} title="To" />,
    cell: ({ row }) => (
      <Place
        name={row.original.toLocationName}
        store={crossStore(row.original) ? row.original.toStoreName : null}
      />
    ),
  },
  {
    id: "reference",
    accessorFn: (t) => t.reference ?? "",
    header: "Reference",
    cell: ({ row }) =>
      row.original.reference ? (
        <span className="text-muted-foreground">{row.original.reference}</span>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    id: "createdAt",
    accessorFn: (t) => t.createdAt ?? "",
    header: ({ column }) => <SortableHeader column={column} title="Created" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {formatCreated(row.original.createdAt)}
      </span>
    ),
  },

  {
    accessorKey: "itemsCount",
    header: ({ column }) => <SortableHeader column={column} title="Items" />,
    cell: ({ row }) => <span>{row.original.itemsCount}</span>,
  },
  {
    accessorKey: "totalQuantity",
    header: ({ column }) => <SortableHeader column={column} title="Units" />,
    cell: ({ row }) => <span>{row.original.totalQuantity ?? 0}</span>,
  },

  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },

  {
    id: "search",
    accessorFn: (t) => {
      const productsText = (t.items ?? [])
        .map(
          (it) =>
            `${it.productName ?? ""} ${it.variantTitle ?? ""} ${it.sku ?? ""} ${
              it.productVariantId
            } x${it.quantity}`,
        )
        .join(" ");

      return [
        t.id,
        t.fromLocationName ?? "",
        t.toLocationName ?? "",
        t.reference ?? "",
        productsText,
      ]
        .join(" ")
        .toLowerCase();
    },
    // hide it from UI
    header: () => null,
    cell: () => null,
    enableSorting: false,
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => <TransferNextStep transfer={row.original} />,
  },
];
