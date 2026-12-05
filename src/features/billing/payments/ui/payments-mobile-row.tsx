"use client";

import * as React from "react";
import { PaymentMethodIcon } from "@/features/billing/payments/ui/payment-method-icon";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Payment, PaymentStatus } from "../types/payment.type";
import { paymentMethodLabel } from "../config/payment-method-label";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import { useFormatMoney } from "@/shared/utils/format-money";
import { minorToMajor } from "../../invoices/schema/invoice.schema";
import { IoMdPrint } from "react-icons/io";

function StatusBadge({ status }: { status: PaymentStatus }) {
  if (status === "confirmed") return <Badge variant="success">Confirmed</Badge>;
  if (status === "succeeded") return <Badge variant="success">Succeeded</Badge>;
  if (status === "pending") return <Badge variant="warning">Pending</Badge>;
  if (status === "failed") return <Badge variant="danger">Failed</Badge>;
  if (status === "cancelled") return <Badge variant="danger">Cancelled</Badge>;
  return <Badge variant="muted">{status}</Badge>;
}

export function PaymentsMobileRow({
  row,
  table,
  onRowClick,
}: DataTableMobileRowProps<Payment>) {
  const p = row.original;
  const { money } = useFormatMoney();

  const date = p.createdAt ? format(new Date(p.createdAt), "dd MMM yyyy") : "—";
  const method = paymentMethodLabel(p.method);
  const amount = money(minorToMajor(p.amountMinor), p.currency);
  const ref = p.reference ?? "—";

  // This expects you pass onReceipt + receiptLoadingId via meta (see PaymentsClient below)
  const meta = (table.options.meta ?? {}) as {
    onReceipt?: (paymentId: string) => void | Promise<void>;
    receiptLoadingId?: string | null;
  };

  const loading = meta.receiptLoadingId === p.id;

  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(p)}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">{amount}</div>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <PaymentMethodIcon method={p.method} className="size-3.5" />
            {date} • {method}
            {p.bankAccountLabel ? ` • ${p.bankAccountLabel}` : ""}
          </div>
        </div>

        <div className="shrink-0">
          <StatusBadge status={p.status} />
        </div>
      </div>

      {/* Details */}
      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Customer</span>
          {p.customerName && p.customerId ? (
            <Link
              href={`/customers/${p.customerId}`}
              className="text-sm font-medium text-primary underline truncate max-w-[65%]"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {p.customerName}
            </Link>
          ) : (
            <span className="text-sm font-medium truncate max-w-[65%]">
              {p.customerName ?? "—"}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Reference</span>
          <span className="text-sm font-medium truncate max-w-[65%]">
            {ref}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Invoice</span>
          {p.invoiceId ? (
            <Link
              href={`/sales/invoices/${p.invoiceId}`}
              className="text-sm font-medium text-primary underline"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              View
            </Link>
          ) : (
            <span className="text-sm font-medium">—</span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Order</span>
          {p.orderId ? (
            <Link
              href={`/sales/orders/${p.orderId}`}
              className="text-sm font-medium text-primary underline"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {p.orderNumber ?? "View"}
            </Link>
          ) : (
            <span className="text-sm font-medium">—</span>
          )}
        </div>

        {/* Action */}
        <div className="pt-2">
          <Button
            disabled={loading}
            isLoading={loading}
            className="w-full h-10"
            onClick={(e) => {
              e.stopPropagation();
              meta.onReceipt?.(p.id);
            }}
          >
            <IoMdPrint />
            Print Receipt
          </Button>
        </div>
      </div>
    </div>
  );
}
