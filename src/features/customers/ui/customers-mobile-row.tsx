"use client";

import { format, isValid, parseISO } from "date-fns";
import { Badge } from "@/shared/ui/badge";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import { customerName } from "../lib/customer-name";
import type { AdminCustomerRow } from "../types/admin-customer.type";

/** A customer on a phone: name, phone and orders; what they've spent. */
export function CustomersMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<AdminCustomerRow>) {
  const c = row.original;
  const { money } = useFormatMoney();
  const isSubscriber = c.entityType === "subscriber";
  const orders = c.orderCount ?? 0;
  const spent = Number(c.totalSpendMinor ?? 0);
  const joined = c.createdAt ? parseISO(c.createdAt) : null;
  const name = customerName(c);

  return (
    <MobileListRow
      // A subscriber has no page of their own to open.
      onClick={onRowClick && !isSubscriber ? () => onRowClick(c) : undefined}
      title={name}
      lines={[
        c.phone || (name !== c.email ? c.email : null),
        facts(
          !isSubscriber && `${orders} order${orders === 1 ? "" : "s"}`,
          joined &&
            isValid(joined) &&
            `${isSubscriber ? "Joined" : "Since"} ${format(joined, "d MMM yyyy")}`,
        ),
      ]}
      amount={spent > 0 ? money(spent / 100) : null}
      status={
        isSubscriber ? (
          <Badge variant="outline">Subscriber</Badge>
        ) : (
          <Badge variant={c.isVerified ? "success" : "outline"}>
            {c.isVerified ? "Verified" : "Unverified"}
          </Badge>
        )
      }
    />
  );
}
