/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import type { ColumnDef } from "@tanstack/react-table";
import type { AdminCustomerRow } from "../types/admin-customer.type";
import { customerName } from "../lib/customer-name";
import { Badge } from "@/shared/ui/badge";
import { format, isValid, parseISO } from "date-fns";
import { SortableHeader } from "@/shared/ui/sortable-header";

// The name invoices and quotes print, so the list matches them.
const name = (c: AdminCustomerRow) => customerName(c);

export function adminCustomersColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<AdminCustomerRow>[] {
  return [
  {
    id: "customer",
    accessorFn: (c) => name(c),
    header: ({ column }) => <SortableHeader column={column} title="Customer" />,
    cell: ({ row }) => {
      const c = row.original;
      const isSubscriber = c.entityType === "subscriber";

      return (
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <div className="font-medium">{name(c)}</div>
            {isSubscriber ? (
              <Badge variant={"clean" as any} className="text-xs">
                Subscriber
              </Badge>
            ) : null}
          </div>
          <div className="text-xs text-muted-foreground">{c.email}</div>
        </div>
      );
    },
  },
  {
    accessorKey: "phone",
    header: "Phone",
    cell: ({ row }) => (
      <span className="text-sm">{row.original.phone ?? "—"}</span>
    ),
  },
  {
    accessorKey: "isVerified",
    header: "Verified",
    cell: ({ row }) => {
      const c = row.original;
      if (c.entityType === "subscriber")
        return <span className="text-sm text-muted-foreground">—</span>;
      return (
        <Badge variant={(c.isVerified ? "success" : "clean") as any}>
          {c.isVerified ? "Verified" : "Unverified"}
        </Badge>
      );
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Created" />,
    cell: ({ row }) => {
      const iso = row.original.createdAt;
      if (!iso) return <span className="text-sm">—</span>;
      const date = parseISO(iso);
      return (
        <span className="text-sm">
          {isValid(date) ? format(date, "MMM d, yyyy") : iso}
        </span>
      );
    },
  },
  {
    id: "orders",
    accessorFn: (c) => c.orderCount ?? 0,
    header: ({ column }) => <SortableHeader column={column} title="Orders" />,
    cell: ({ row }) => (
      <span className="text-sm tabular-nums">
        {row.original.orderCount ?? 0}
      </span>
    ),
  },
  {
    id: "totalSpend",
    accessorFn: (c) => Number(c.totalSpendMinor ?? 0),
    header: ({ column }) => (
      <SortableHeader column={column} title="Total spend" />
    ),
    cell: ({ row }) => {
      const minor = Number(row.original.totalSpendMinor ?? 0);
      if (minor === 0)
        return <span className="text-sm text-muted-foreground">—</span>;
      return (
        <span className="text-sm font-medium tabular-nums">
          {money(minor / 100)}
        </span>
      );
    },
  },
  {
    id: "search",
    accessorFn: (c) =>
      [
        c.id,
        c.email,
        c.firstName ?? "",
        c.lastName ?? "",
        c.displayName ?? "",
        c.phone ?? "",
        c.entityType ?? "customer",
      ]
        .join(" ")
        .toLowerCase(),
    header: () => null,
    cell: () => null,
    enableSorting: false,
  },
  ];
}
