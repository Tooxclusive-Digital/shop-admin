"use client";

import { RELATED_LINK } from "@/shared/config/link-styles";
import Link from "next/link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Invoice } from "../types/invoice.type";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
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

  const isCreditNote = inv.type === "credit_note";
  const orderNumber = (inv.meta?.orderNumber ?? "") as string;
  const orderId = inv.orderId;
  const rawCustomerName = inv.customerSnapshot?.name;
  const customerName =
    rawCustomerName && rawCustomerName !== "Customer" ? rawCustomerName : null;
  // Part paid: the amount alone would read as all still owed, or all in.
  const partPaid =
    !isCreditNote && inv.balanceMinor > 0 && inv.balanceMinor < inv.totalMinor;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(inv))}
      title={
        customerName ?? (
          <span className="font-normal text-muted-foreground">No customer</span>
        )
      }
      lines={[
        <>
          {isCreditNote ? "Credit note " : ""}
          {inv.number ?? "No number yet"}
          {orderNumber && orderId ? (
            <>
              {" · "}
              <Link
                href={`/sales/orders/${orderId}`}
                className={RELATED_LINK}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                {orderNumber}
              </Link>
            </>
          ) : null}
        </>,
        facts(
          inv.createdAt && format(new Date(inv.createdAt), "d MMM yyyy"),
          partPaid &&
            `${money(minorToMajor(inv.balanceMinor), inv.currency)} due`,
        ),
      ]}
      amount={money(minorToMajor(inv.totalMinor), inv.currency)}
      status={<StatusBadge status={inv.status} />}
    />
  );
}
