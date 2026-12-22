// src/features/analytics/commerce/ui/recent-orders-mobile-row.tsx
"use client";

import Link from "next/link";
import Image from "next/image";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";
import { formatOrderDate } from "@/features/orders/lib/order-date";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { RecentOrderRow } from "../../overview/types/commerce-analytics.type";

function StatusBadge({ status }: { status: string }) {
  const s = (status ?? "").toLowerCase();
  return (
    <Badge variant={getOrderStatusVariant(s)}>{getOrderStatusLabel(s)}</Badge>
  );
}

export function RecentOrdersMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<RecentOrderRow>) {
  const o = row.original;
  const [first, ...others] = o.itemsPreview ?? [];
  const { money } = useFormatMoney();

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(o))}
      media={
        <div className="size-12 overflow-hidden rounded-md border bg-muted">
          {first?.imageUrl ? (
            <Image
              src={first.imageUrl}
              alt={first.productName ?? "Product"}
              className="size-full object-cover"
              width={48}
              height={48}
            />
          ) : null}
        </div>
      }
      title={
        <Link
          href={`/sales/orders/${o.id}`}
          className="hover:underline"
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {o.orderNumber ?? "—"}
        </Link>
      }
      lines={[
        first &&
          `${first.productName ?? "Item"}${others.length ? ` +${others.length} more` : ""}`,
        formatOrderDate(o.paidAt ?? o.createdAt),
      ]}
      amount={money(o.totalMinor ?? 0, o.currency)}
      status={<StatusBadge status={o.status} />}
    />
  );
}
