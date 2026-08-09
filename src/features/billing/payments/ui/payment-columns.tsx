"use client";

import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { format } from "date-fns";
import type { Payment, PaymentStatus } from "../types/payment.type";
import { minorToMajor } from "../../invoices/schema/invoice.schema";
import { IoMdPrint } from "react-icons/io";
import { FaMailBulk } from "react-icons/fa";
import { getPaymentStatusVariant } from "@/shared/lib/status-variants";

const PAYMENT_STATUS_LABEL: Record<string, string> = {
  succeeded: "Succeeded",
  confirmed: "Confirmed",
  pending: "Pending",
  failed: "Failed",
  cancelled: "Cancelled",
};

function StatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge variant={getPaymentStatusVariant(status)}>
      {PAYMENT_STATUS_LABEL[status] ?? status}
    </Badge>
  );
}

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: "Bank Transfer",
  cash: "Cash",
  gateway: "Gateway",
  card_manual: "Card",
  other: "Other",
};

export const paymentColumns = (
  money: (value: unknown, currency?: string | null) => string,
  opts?: {
    onReceipt?: (paymentId: string) => void;
    receiptLoadingId?: string | null;
    payments?: Payment[];
    // Drops Method/Provider/Reference/Status — used by InvoicePaymentsAccordion,
    // where those fields are redundant on an invoice already showing balance
    // and status elsewhere on the page.
    compact?: boolean;
  },
): ColumnDef<Payment>[] => {
  // If every row is Zoho-managed, drop the actions column entirely
  const allZoho =
    (opts?.payments?.length ?? 0) > 0 &&
    (opts?.payments?.every((p) => p.provider === "zoho") ?? false);

  const cols: ColumnDef<Payment>[] = [
    {
      accessorKey: "createdAt",
      header: ({ column }) => <SortableHeader column={column} title="Date" />,
      cell: ({ row }) => {
        const v = row.original.createdAt;
        return v ? format(new Date(v), "dd MMM yyyy") : "—";
      },
    },
    ...(opts?.compact
      ? []
      : ([
          {
            accessorKey: "method",
            header: ({ column }) => (
              <SortableHeader column={column} title="Method" />
            ),
            cell: ({ row }) => {
              const method = row.original.method;
              return PAYMENT_METHOD_LABEL[method] ?? method ?? "—";
            },
          },
          {
            accessorKey: "provider",
            header: ({ column }) => (
              <SortableHeader column={column} title="Provider" />
            ),
            cell: ({ row }) => {
              const provider = row.original.provider;
              return provider
                ? provider.charAt(0).toUpperCase() + provider.slice(1)
                : "—";
            },
          },
        ] satisfies ColumnDef<Payment>[])),
    {
      id: "order",
      header: () => "Order",
      cell: ({ row }) => {
        const orderId = row.original.orderId;
        if (!orderId) return "—";
        return (
          <Link
            href={`/sales/orders/${orderId}`}
            className="text-primary underline"
            onClick={(e) => e.stopPropagation()}
          >
            {row.original.orderNumber ?? "View"}
          </Link>
        );
      },
    },
    {
      id: "invoice",
      header: () => "Invoice",
      cell: ({ row }) => {
        const invoiceId = row.original.invoiceId;
        if (!invoiceId) return "—";
        return (
          <Link
            href={`/sales/invoices/${invoiceId}`}
            className="text-primary underline"
            onClick={(e) => e.stopPropagation()}
          >
            View
          </Link>
        );
      },
    },
    {
      accessorKey: "amountMinor",
      header: ({ column }) => <SortableHeader column={column} title="Amount" />,
      cell: ({ row }) =>
        money(
          minorToMajor(row.original.amountMinor),
          row.original.currency,
        ),
    },
    ...(opts?.compact
      ? []
      : ([
          {
            accessorKey: "reference",
            header: () => "Reference",
            cell: ({ row }) => row.original.reference ?? "—",
          },
          {
            accessorKey: "status",
            header: ({ column }) => (
              <SortableHeader column={column} title="Status" />
            ),
            cell: ({ row }) => <StatusBadge status={row.original.status} />,
          },
        ] satisfies ColumnDef<Payment>[])),
  ];

  if (!allZoho) {
    cols.push({
      id: "actions",
      header: () => "Actions",
      cell: ({ row }) => {
        const paymentId = row.original.id;
        const loading = opts?.receiptLoadingId === paymentId;

        return (
          <div className="space-x-3">
            <Button
              disabled={loading}
              onClick={(e) => {
                e.stopPropagation();
                opts?.onReceipt?.(paymentId);
              }}
              isLoading={loading}
              className="min-w-[120px] h-10"
            >
              <IoMdPrint />
              Print Receipt
            </Button>
            <Button className="min-w-[120px] h-10">
              <FaMailBulk /> Email
            </Button>
          </div>
        );
      },
    });
  }

  return cols;
};
