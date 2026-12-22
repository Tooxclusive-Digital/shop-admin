"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import type { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import Link from "next/link";
import { Badge } from "@/shared/ui/badge";
import type { Invoice } from "../types/invoice.type";
import { minorToMajor } from "../schema/invoice.schema";
import { SortableHeader } from "@/shared/ui/sortable-header"; // adjust path if different
import { format } from "date-fns";
import {
  getInvoiceStatusLabel,
  getInvoiceStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ status }: { status: string }) {
  return (
    <Badge variant={getInvoiceStatusVariant(status)}>
      {getInvoiceStatusLabel(status)}
    </Badge>
  );
}

export const invoiceColumns = (
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<Invoice>[] => [
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Date" />,
    cell: ({ row }) => {
      const v = row.original.createdAt;
      return v ? format(new Date(v), "dd MMM yyyy") : "—";
    },
  },
  {
    id: "customerName",
    header: "Customer",
    enableSorting: false,
    cell: ({ row }) => {
      const name = row.original.customerSnapshot?.name;
      return name && name !== "Customer" ? (
        <CustomerLink
          customerId={row.original.customerId}
          className="block max-w-48 truncate"
        >
          {name}
        </CustomerLink>
      ) : (
        "—"
      );
    },
  },
  {
    accessorKey: "number",
    header: ({ column }) => <SortableHeader column={column} title="Invoice#" />,
    cell: ({ row }) =>
      row.original.type === "credit_note" ? (
        <span className="flex items-center gap-2">
          {row.original.number ?? "—"}
          <span className="rounded border px-1 py-0.5 text-[11px] font-medium text-muted-foreground">
            Credit note
          </span>
        </span>
      ) : (
        (row.original.number ?? "—")
      ),
  },
  {
    id: "orderNumber",
    header: ({ column }) => <SortableHeader column={column} title="Order#" />,
    // sorting for derived values needs a sortingFn (see note below)
    cell: ({ row }) => {
      const orderNumber = row.original.meta?.orderNumber as string | undefined;
      const orderId = row.original.orderId;

      if (!orderNumber || !orderId) return "—";

      // keep this link clickable even when the row is clickable
      return (
        <Link
          href={`/sales/orders/${orderId}`}
          className={RELATED_LINK}
          onClick={(e) => e.stopPropagation()}
        >
          {orderNumber}
        </Link>
      );
    },
    sortingFn: (a, b) => {
      const av = (a.original.meta?.orderNumber ?? "") as string;
      const bv = (b.original.meta?.orderNumber ?? "") as string;
      return av.localeCompare(bv);
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "totalMinor",
    header: ({ column }) => <SortableHeader column={column} title="Amount" />,
    cell: ({ row }) =>
      money(
        minorToMajor(row.original.totalMinor),
        row.original.currency,
      ),
  },
  {
    accessorKey: "balanceMinor",
    header: ({ column }) => (
      <SortableHeader column={column} title="Balance Due" />
    ),
    cell: ({ row }) =>
      money(
        minorToMajor(row.original.balanceMinor),
        row.original.currency,
      ),
  },
];
