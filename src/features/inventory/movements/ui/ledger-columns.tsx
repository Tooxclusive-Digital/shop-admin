"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/shared/ui/badge";
import type { InventoryLedgerRow } from "../types/ledger.type";
import {
  getMovementTypeLabel,
  getMovementTypeVariant,
} from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function TypeBadge({ type }: { type: string }) {
  return (
    <Badge variant={getMovementTypeVariant(type)}>
      {getMovementTypeLabel(type)}
    </Badge>
  );
}

function Delta({ n }: { n: number }) {
  const isNeg = Number(n) < 0;
  return (
    <span className={isNeg ? "text-red-600" : "text-green-600"}>
      {n > 0 ? `+${n}` : `${n}`}
    </span>
  );
}

export const ledgerColumns = (): ColumnDef<InventoryLedgerRow>[] => [
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Time" />,
    cell: ({ row }) =>
      row.original.createdAt
        ? new Date(row.original.createdAt).toLocaleString()
        : "—",
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => <TypeBadge type={row.original.type} />,
  },
  {
    id: "location",
    header: "Location",
    cell: ({ row }) => {
      const r = row.original;
      return (
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">
            {r.locationName ?? "Unknown location"}
          </div>
        </div>
      );
    },
  },
  {
    id: "variant",
    header: "Variant",
    cell: ({ row }) => {
      const r = row.original;
      return (
        <div className="min-w-0">
          <div className="text-sm font-medium truncate">
            {r.variantName ?? "Unknown variant"}
          </div>
        </div>
      );
    },
  },
  {
    id: "deltaAvailable",
    accessorFn: (r) => Number(r.deltaAvailable ?? 0),
    header: ({ column }) => (
      <SortableHeader column={column} title="Available Δ" />
    ),
    cell: ({ row }) => {
      const n = Number(row.original.deltaAvailable ?? 0);
      if (n === 0) return <span className="text-muted-foreground">—</span>;
      return <Delta n={n} />;
    },
  },
  {
    id: "deltaReserved",
    accessorFn: (r) => Number(r.deltaReserved ?? 0),
    header: ({ column }) => (
      <SortableHeader column={column} title="Reserved Δ" />
    ),
    cell: ({ row }) => {
      const n = Number(row.original.deltaReserved ?? 0);
      if (n === 0) return <span className="text-muted-foreground">—</span>;
      return <Delta n={n} />;
    },
  },
  {
    accessorKey: "note",
    header: "Note",
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {row.original.note ?? "—"}
      </span>
    ),
  },
];
