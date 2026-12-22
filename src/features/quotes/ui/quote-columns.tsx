// features/quotes/components/quote-columns.tsx
"use client";

import { ROW_LINK } from "@/shared/config/link-styles";
import type { ColumnDef } from "@tanstack/react-table";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Badge } from "@/shared/ui/badge";
import type { Quote, QuoteStatus } from "../types/quote.type";
import { Button } from "@/shared/ui/button";
import { Eye, MoreVertical } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import {
  getQuoteStatusLabel,
  getQuoteStatusVariant,
} from "@/shared/lib/status-variants";
import { SortableHeader } from "@/shared/ui/sortable-header";

function StatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge variant={getQuoteStatusVariant(status)}>
      {getQuoteStatusLabel(status)}
    </Badge>
  );
}

// Quote amounts are stored in whole naira despite the *Minor names (see
// quote.type.ts), so the total goes through money(), not fromMinor().
export function quoteColumns(
  money: (value: unknown, currency?: string | null) => string,
): ColumnDef<Quote>[] {
  return [
  {
    accessorKey: "quoteNumber",
    header: "Quote #",
    cell: ({ row }) => {
      const q = row.original;
      return (
        <Link
          href={`/sales/rfqs/${q.id}`}
          className={ROW_LINK}
          onClick={(e) => e.stopPropagation()}
        >
          {q.quoteNumber ?? q.id.slice(0, 8)}
        </Link>
      );
    },
  },
  {
    accessorKey: "customerName",
    header: "Customer",
    cell: ({ row }) => {
      const q = row.original;
      return (
        <div className="flex min-w-0 flex-col">
          <CustomerLink
            customerId={q.customerId}
            className="block max-w-56 truncate font-medium"
          >
            {q.customerName}
          </CustomerLink>
          {q.customerEmail && (
            <span className="max-w-56 truncate text-xs text-muted-foreground">
              {q.customerEmail}
            </span>
          )}
        </div>
      );
    },
  },
  {
    id: "total",
    accessorFn: (q) => Number(q.totalMinor ?? 0),
    header: ({ column }) => (
      <div className="flex justify-end">
        <SortableHeader column={column} title="Total" />
      </div>
    ),
    cell: ({ row }) => {
      const q = row.original;
      return (
        <div className="whitespace-nowrap text-right tabular-nums">
          {money(Number(q.totalMinor ?? 0), q.currency)}
        </div>
      );
    },
  },
  {
    accessorKey: "status",
    header: ({ column }) => <SortableHeader column={column} title="Status" />,
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => <SortableHeader column={column} title="Created" />,
    cell: ({ row }) =>
      row.original.createdAt
        ? new Date(row.original.createdAt).toLocaleString()
        : "—",
  },
  {
    id: "actions",
    header: () => <p className="text-right ml-auto pr-4">Actions</p>,
    cell: ({ row }) => <QuoteRowActions id={row.original.id} />,
  },
  ];
}

/** The row itself already navigates to the quote, so "View" is a
 *  duplicate of that — it stays as the menu's one entry so the actions
 *  column is consistent with every other table, and so there is a
 *  visible affordance on a row whose click target is otherwise implicit.
 *  Real quote actions (convert, send to Zoho, PDF) live on the detail
 *  page and are not row-level. */
function QuoteRowActions({ id }: { id: string }) {
  const router = useRouter();

  return (
    <div className="flex items-center justify-end pr-4">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Quote actions"
            className="size-8 text-muted-foreground hover:text-foreground"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertical className="size-4" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          align="end"
          className="w-44"
          onClick={(e) => e.stopPropagation()}
        >
          <DropdownMenuItem onSelect={() => router.push(`/sales/rfqs/${id}`)}>
            <Eye className="size-4" />
            View quote
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
