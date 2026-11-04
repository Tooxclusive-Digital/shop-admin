"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { AbandonedCart } from "../types/abandoned-cart.type";
import { Badge } from "@/shared/ui/badge";
import { format, parseISO, isValid } from "date-fns";
import { getRecoveryEmailVariant } from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function fmt(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = parseISO(iso);
  return isValid(d) ? format(d, "MMM d, yyyy · HH:mm") : "—";
}

export function abandonedCartsColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<AbandonedCart>[] {
  return [
  {
    id: "search",
    accessorFn: (c) =>
      [
        c.customerEmail ?? "",
        c.customerFirstName ?? "",
        c.customerLastName ?? "",
        c.storeName ?? "",
      ]
        .join(" ")
        .toLowerCase(),
    header: () => null,
    cell: () => null,
    enableSorting: false,
  },
  {
    id: "customer",
    header: "Customer",
    cell: ({ row }) => {
      const c = row.original;
      const name = [c.customerFirstName, c.customerLastName]
        .filter(Boolean)
        .join(" ");
      return (
        <div className="space-y-0.5">
          {name && (
            <div className="font-medium text-sm">
              <CustomerLink customerId={c.customerId}>{name}</CustomerLink>
            </div>
          )}
          <div className="text-xs text-muted-foreground">
            {c.customerEmail ?? "Guest"}
          </div>
        </div>
      );
    },
  },
  {
    id: "store",
    header: "Store",
    cell: ({ row }) => (
      <span className="text-sm">{row.original.storeName ?? "—"}</span>
    ),
  },
  {
    id: "items",
    header: "Items",
    cell: ({ row }) => (
      <span className="text-sm tabular-nums">
        {row.original.itemCount ?? 0}
      </span>
    ),
  },
  {
    id: "total",
    accessorFn: (c) => Number(c.total ?? 0),
    header: ({ column }) => (
      <SortableHeader column={column} title="Cart total" />
    ),
    cell: ({ row }) => {
      const total = Number(row.original.total ?? 0);
      return (
        <span className="text-sm font-medium tabular-nums">
          {money(total, row.original.currency)}
        </span>
      );
    },
  },
  {
    accessorKey: "abandonedAt",
    header: ({ column }) => (
      <SortableHeader column={column} title="Abandoned" />
    ),
    cell: ({ row }) => (
      <span className="text-sm text-muted-foreground">
        {fmt(row.original.abandonedAt)}
      </span>
    ),
  },
  {
    id: "recovery",
    header: "Recovery email",
    cell: ({ row }) => {
      const sent = row.original.recoverySentAt;
      return (
        <Badge variant={getRecoveryEmailVariant(!!sent)}>
          {sent ? `Sent ${fmt(sent)}` : "Not sent"}
        </Badge>
      );
    },
  },
  ];
}
