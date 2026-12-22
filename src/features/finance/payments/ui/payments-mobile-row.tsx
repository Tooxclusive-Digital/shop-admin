"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import * as React from "react";
import { PaymentMethodIcon } from "@/features/finance/payments/ui/payment-method-icon";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Payment, PaymentStatus } from "../types/payment.type";
import { paymentMethodLabel } from "../config/payment-method-label";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { format } from "date-fns";
import { useFormatMoney } from "@/shared/utils/format-money";
import { minorToMajor } from "../../invoices/schema/invoice.schema";
import { Printer } from "lucide-react";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";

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

  // The table passes these through its meta, as for the desktop menu.
  const meta = (table.options.meta ?? {}) as {
    onReceipt?: (paymentId: string) => void | Promise<void>;
    receiptLoadingId?: string | null;
  };
  const printing = meta.receiptLoadingId === p.id;
  const link = `${RELATED_LINK} shrink-0`;
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      title={
        p.customerName && p.customerId ? (
          <Link
            href={`/customers/${p.customerId}`}
            className={RELATED_LINK}
            onClick={stop}
            onPointerDown={stop}
          >
            {p.customerName}
          </Link>
        ) : (
          (p.customerName ?? p.reference ?? "No customer")
        )
      }
      lines={[
        <span key="method" className="flex min-w-0 items-center gap-1.5">
          <PaymentMethodIcon method={p.method} className="size-3.5 shrink-0" />
          <span className="truncate">
            {facts(paymentMethodLabel(p.method), p.bankAccountLabel)}
          </span>
        </span>,
        facts(
          p.createdAt && format(new Date(p.createdAt), "d MMM yyyy"),
          p.customerName && p.reference,
        ),
        (p.orderId || p.invoiceId) && (
          <span className="flex items-center gap-3">
            {p.orderId && (
              <Link
                href={`/sales/orders/${p.orderId}`}
                className={link}
                onClick={stop}
                onPointerDown={stop}
              >
                {p.orderNumber ?? "Order"}
              </Link>
            )}
            {p.invoiceId && (
              <Link
                href={`/sales/invoices/${p.invoiceId}`}
                className={link}
                onClick={stop}
                onPointerDown={stop}
              >
                Invoice
              </Link>
            )}
          </span>
        ),
      ]}
      amount={money(minorToMajor(p.amountMinor), p.currency)}
      status={<StatusBadge status={p.status} />}
      actions={
        <Button
          variant="ghost"
          size="icon"
          className="size-8 text-muted-foreground"
          aria-label="Print receipt"
          isLoading={printing}
          disabled={printing}
          onClick={() => meta.onReceipt?.(p.id)}
        >
          {!printing && <Printer className="size-4" />}
        </Button>
      }
    />
  );
}
