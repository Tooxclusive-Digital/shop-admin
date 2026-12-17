"use client";

import Link from "next/link";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Invoice } from "../types/invoice.type";
import { Badge } from "@/shared/ui/badge";
import { minorToMajor } from "../schema/invoice.schema";
import { useFormatMoney } from "@/shared/utils/format-money";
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

export function InvoicesMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Invoice>) {
  const inv = row.original;
  const { money } = useFormatMoney();

  const date = inv.createdAt
    ? format(new Date(inv.createdAt), "dd MMM yyyy")
    : "—";
  const number = inv.number ?? "—";

  const amount = money(minorToMajor(inv.totalMinor), inv.currency);
  const balance = money(minorToMajor(inv.balanceMinor), inv.currency);

  const orderNumber = (inv.meta?.orderNumber ?? "") as string;
  const orderId = inv.orderId;
  const rawCustomerName = inv.customerSnapshot?.name;
  const customerName =
    rawCustomerName && rawCustomerName !== "Customer"
      ? rawCustomerName
      : undefined;

  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(inv)}
    >
      {/* Top line: Invoice# + status */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="font-medium truncate">
            {inv.type === "credit_note" ? "Credit note" : "Invoice"} {number}
          </div>
          {customerName ? (
            <div className="mt-0.5 text-sm text-muted-foreground truncate">
              <CustomerLink customerId={inv.customerId}>
                {customerName}
              </CustomerLink>
            </div>
          ) : null}
          <div className="mt-1 text-xs text-muted-foreground">{date}</div>
        </div>

        <div className="shrink-0">
          <StatusBadge status={inv.status} />
        </div>
      </div>

      {/* Details */}
      <div className="mt-3 space-y-2">
        {orderNumber && orderId ? (
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">Order</span>
            <Link
              href={`/sales/orders/${orderId}`}
              className="text-sm font-medium text-primary underline"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {orderNumber}
            </Link>
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Amount</span>
          <span className="text-sm font-medium">{amount}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Balance due</span>
          <span className="text-sm font-medium">{balance}</span>
        </div>
      </div>
    </div>
  );
}
