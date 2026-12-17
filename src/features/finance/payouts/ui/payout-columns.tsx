"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { format, parseISO } from "date-fns";
import { Badge } from "@/shared/ui/badge";
import { SortableHeader } from "@/shared/ui/sortable-header";
import {
  getPayoutStatusLabel,
  getPayoutStatusVariant,
} from "@/shared/lib/status-variants";
import type { Payout } from "../types/payout.type";

type FromMinor = (minor: unknown, currency?: string | null) => string;

export function formatPayoutDate(iso: string | null) {
  return iso ? format(parseISO(iso), "dd MMM yyyy") : "—";
}

export function PayoutStatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={getPayoutStatusVariant(status)}>
      {getPayoutStatusLabel(status)}
    </Badge>
  );
}

const Right = ({ children }: { children: React.ReactNode }) => (
  <div className="text-right tabular-nums">{children}</div>
);

export function payoutColumns(fromMinor: FromMinor): ColumnDef<Payout>[] {
  return [
    {
      accessorKey: "settlementDate",
      header: ({ column }) => <SortableHeader column={column} title="Date" />,
      cell: ({ row }) => formatPayoutDate(row.original.settlementDate),
    },
    {
      accessorKey: "status",
      header: () => "Status",
      cell: ({ row }) => <PayoutStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "salesMinor",
      header: () => <Right>Sales</Right>,
      cell: ({ row }) => (
        <Right>{fromMinor(row.original.salesMinor, row.original.currency)}</Right>
      ),
    },
    {
      accessorKey: "feesMinor",
      header: () => <Right>Fees</Right>,
      cell: ({ row }) => (
        <Right>{fromMinor(row.original.feesMinor, row.original.currency)}</Right>
      ),
    },
    {
      accessorKey: "paidOutMinor",
      header: () => <Right>Paid to bank</Right>,
      cell: ({ row }) => (
        <Right>
          <span className="font-semibold">
            {fromMinor(row.original.paidOutMinor, row.original.currency)}
          </span>
        </Right>
      ),
    },
  ];
}
