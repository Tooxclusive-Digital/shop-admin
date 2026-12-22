"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import type { ColumnDef } from "@tanstack/react-table";
import { PaymentMethodIcon } from "@/features/finance/payments/ui/payment-method-icon";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import Link from "next/link";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { SortableHeader } from "@/shared/ui/sortable-header";
import { format } from "date-fns";
import type { Payment, PaymentStatus } from "../types/payment.type";
import { paymentMethodLabel } from "../config/payment-method-label";
import { minorToMajor } from "../../invoices/schema/invoice.schema";
import { Loader2, Mail, MoreVertical, Printer } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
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

export const paymentColumns = (
  money: (value: unknown, currency?: string | null) => string,
  opts?: {
    onReceipt?: (paymentId: string) => void;
    receiptLoadingId?: string | null;
    onEmailReceipt?: (paymentId: string) => void;
    emailLoadingId?: string | null;
    payments?: Payment[];
    // Drops Customer/Method/Status — used by InvoicePaymentsAccordion,
    // where those fields are redundant on an invoice already showing its
    // customer, balance and status elsewhere on the page.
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
            id: "customer",
            header: () => "Customer",
            cell: ({ row }) => {
              const { customerId, customerName } = row.original;
              if (!customerName) return "—";
              return (
                <CustomerLink
                  customerId={customerId}
                  className="block max-w-48 truncate"
                >
                  {customerName}
                </CustomerLink>
              );
            },
          },
          {
            accessorKey: "method",
            header: ({ column }) => (
              <SortableHeader column={column} title="Method" />
            ),
            // Method and provider are both "how this was paid" — stacked
            // into one cell instead of two columns, same consolidation
            // used on the employee table (name+email, role+department).
            cell: ({ row }) => {
              const method = row.original.method;
              const provider = row.original.provider;
              // Online payments name their provider; the rest the account
              // the money went into.
              const via = provider
                ? provider.charAt(0).toUpperCase() + provider.slice(1)
                : row.original.bankAccountLabel;
              return (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <PaymentMethodIcon method={method} />
                    {paymentMethodLabel(method)}
                  </div>
                  {via && (
                    <div className="text-xs text-muted-foreground truncate">
                      {via}
                    </div>
                  )}
                </div>
              );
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
            className={RELATED_LINK}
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
            className={RELATED_LINK}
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
        money(minorToMajor(row.original.amountMinor), row.original.currency),
    },
    ...(opts?.compact
      ? []
      : ([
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
      header: () => <p className="text-right ml-auto pr-4">Actions</p>,
      cell: ({ row }) => {
        const paymentId = row.original.id;
        const loading = opts?.receiptLoadingId === paymentId;
        const emailLoading = opts?.emailLoadingId === paymentId;

        const busy = loading || emailLoading;

        return (
          <div className="flex items-center justify-end pr-4">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Payment actions"
                  className="size-8 text-muted-foreground hover:text-foreground"
                  // The row navigates to the payment; the menu must not
                  // also trigger that.
                  onClick={(e) => e.stopPropagation()}
                >
                  {busy ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <MoreVertical className="size-4" />
                  )}
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                className="w-44"
                onClick={(e) => e.stopPropagation()}
              >
                <DropdownMenuItem
                  disabled={loading}
                  onSelect={() => opts?.onReceipt?.(paymentId)}
                >
                  <Printer className="size-4" />
                  {loading ? "Preparing…" : "Print receipt"}
                </DropdownMenuItem>

                <DropdownMenuItem
                  disabled={emailLoading}
                  onSelect={() => opts?.onEmailReceipt?.(paymentId)}
                >
                  <Mail className="size-4" />
                  {emailLoading ? "Sending…" : "Email receipt"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    });
  }

  return cols;
};
