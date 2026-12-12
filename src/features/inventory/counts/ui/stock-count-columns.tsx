"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import { SortableHeader } from "@/shared/ui/sortable-header";
import {
  getStockCountStatusLabel,
  getStockCountStatusVariant,
} from "@/shared/lib/status-variants";
import type { StockCountListItem } from "../types/stock-count.type";

/** "10 Nov 2026, 14:02": one short line, so rows stay one line tall. */
export function formatCountDate(ts?: string | null) {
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

/** "+3", "−2", "0": units found or missing. */
export function signed(n: number) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${Math.abs(n)}`;
  return "0";
}

/**
 * What an applied count found: how many items were off and by how many
 * units overall. Nothing until it's applied.
 */
export function countOutcome(c: StockCountListItem) {
  if (c.status !== "completed") return null;
  if (c.off === 0) return "All matched";
  return `${c.off} off · ${signed(c.variance)} unit${Math.abs(c.variance) === 1 ? "" : "s"}`;
}

export const stockCountColumns: ColumnDef<StockCountListItem>[] = [
  {
    accessorKey: "reference",
    header: ({ column }) => <SortableHeader column={column} title="Count" />,
    cell: ({ row }) => (
      <span className="font-medium">{row.original.reference}</span>
    ),
  },
  {
    id: "location",
    accessorFn: (c) => (c.locationName ?? "").toLowerCase(),
    header: ({ column }) => <SortableHeader column={column} title="Location" />,
    cell: ({ row }) => row.original.locationName ?? "Unknown",
  },
  {
    id: "createdAt",
    accessorFn: (c) => c.createdAt ?? "",
    header: ({ column }) => <SortableHeader column={column} title="Started" />,
    cell: ({ row }) => (
      <span className="whitespace-nowrap text-muted-foreground tabular-nums">
        {formatCountDate(row.original.createdAt)}
        {row.original.createdBy ? ` · ${row.original.createdBy}` : ""}
      </span>
    ),
  },
  {
    accessorKey: "lines",
    header: ({ column }) => <SortableHeader column={column} title="Items" />,
    cell: ({ row }) => (
      <span className="tabular-nums">{row.original.lines}</span>
    ),
  },
  {
    id: "outcome",
    header: "Result",
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums text-muted-foreground">
        {countOutcome(row.original) ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => (
      <Badge variant={getStockCountStatusVariant(row.original.status)}>
        {getStockCountStatusLabel(row.original.status)}
      </Badge>
    ),
  },
  {
    id: "search",
    accessorFn: (c) =>
      [c.reference, c.locationName ?? "", c.createdBy ?? "", c.note ?? ""]
        .join(" ")
        .toLowerCase(),
    header: () => null,
    cell: () => null,
    enableSorting: false,
  },
];
