// features/quotes/components/quote-columns.tsx
"use client";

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

export const quoteColumns: ColumnDef<Quote>[] = [
  {
    accessorKey: "quoteNumber",
    header: "Quote #",
    cell: ({ row }) => {
      const q = row.original;
      return (
        <Link
          href={`/sales/rfqs/${q.id}`}
          className="text-primary hover:underline font-medium"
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
        <div className="flex flex-col">
          <CustomerLink customerId={q.customerId} className="font-medium">
            {q.customerName}
          </CustomerLink>
        </div>
      );
    },
  },
  {
    accessorKey: "customerEmail",
    header: "Email",
    cell: ({ row }) => {
      const q = row.original;
      return (
        <div className="flex flex-col">
          <span className="font-medium">{q.customerEmail || "—"}</span>
          <span className="text-xs text-muted-foreground">
            {q.customerNote ? "Has note" : "No note"}
          </span>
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
