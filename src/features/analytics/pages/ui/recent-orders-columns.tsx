// src/features/analytics/commerce/ui/recent-orders-columns.tsx
"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import type { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/shared/ui/badge";
import type { RecentOrderRow } from "../../overview/types/commerce-analytics.type";
import {
  getOrderStatusLabel,
  getOrderStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ status }: { status: string }) {
  const s = (status ?? "").toLowerCase();
  return (
    <Badge variant={getOrderStatusVariant(s)}>{getOrderStatusLabel(s)}</Badge>
  );
}

function fmtWhen(row: RecentOrderRow) {
  const iso = row.paidAt ?? row.createdAt;
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

export function recentOrdersColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<RecentOrderRow>[] {
  return [
  {
    accessorKey: "orderNumber",
    header: "Order #",
    cell: ({ row }) => {
      const o = row.original;
      return (
        <Link
          href={`/sales/orders/${o.id}`}
          className={ROW_LINK}
        >
          {o.orderNumber}
        </Link>
      );
    },
  },

  {
    accessorKey: "itemsPreview",
    header: "Items",
    cell: ({ row }) => {
      const items = row.original.itemsPreview ?? [];
      if (!items.length)
        return <span className="text-muted-foreground">—</span>;

      return (
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {items.slice(0, 3).map((it, idx) => (
              <div
                key={`${it.imageUrl ?? "img"}-${idx}`}
                className="h-7 w-7 overflow-hidden rounded-full border bg-muted"
                title={it.productName ?? undefined}
              >
                {it.imageUrl ? (
                  <Image
                    src={it.imageUrl}
                    alt={it.productName ?? "Product"}
                    className="h-full w-full object-cover"
                    width={28}
                    height={28}
                  />
                ) : null}
              </div>
            ))}
          </div>

          <div className="min-w-0">
            <div className="truncate text-sm font-medium">
              {items[0]?.productName ?? "Item"}
              {items.length > 1 ? (
                <span className="text-muted-foreground">
                  {" "}
                  +{items.length - 1} more
                </span>
              ) : null}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {items[0]?.category ?? "—"}
            </div>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "totalMinor",
    header: () => <div className="text-right">Total</div>,
    cell: ({ row }) => {
      const o = row.original;
      return (
        <div className="text-right">
          {money(o.totalMinor ?? 0, o.currency)}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: "When",
    cell: ({ row }) => fmtWhen(row.original),
  },
  ];
}
