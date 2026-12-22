"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import type { AbandonedCart } from "../types/abandoned-cart.type";
import { Badge } from "@/shared/ui/badge";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import { getRecoveryEmailVariant } from "@/shared/lib/status-variants";

export function AbandonedCartsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<AbandonedCart>) {
  const c = row.original;
  const { money } = useFormatMoney();
  const name = [c.customerFirstName, c.customerLastName]
    .filter(Boolean)
    .join(" ");

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(c))}
      title={name || c.customerEmail || "Guest"}
      lines={[
        name ? (c.customerEmail ?? "No email") : null,
        facts(
          `${c.itemCount ?? 0} item${c.itemCount === 1 ? "" : "s"}`,
          c.storeName,
        ),
        c.abandonedAt && formatOrderDate(c.abandonedAt),
      ]}
      amount={money(Number(c.total ?? 0), c.currency)}
      status={
        <Badge variant={getRecoveryEmailVariant(!!c.recoverySentAt)}>
          {c.recoverySentAt ? "Email sent" : "Not emailed"}
        </Badge>
      }
    />
  );
}
