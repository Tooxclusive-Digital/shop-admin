"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { softTone } from "@/shared/utils/tone";
import { MoreVertical, Paperclip, Trash2 } from "lucide-react";

import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import type { Expense } from "../types/expense.type";

/** "12 Sep 2026" — short enough for a column, unambiguous about the
 *  month, which a numeric format is not across regions. */
function formatDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

export const expenseColumns = ({
  money,
  canDelete,
  onDelete,
}: {
  money: (value: unknown) => string;
  canDelete: boolean;
  onDelete: (row: Expense) => void;
}): ColumnDef<Expense>[] => [
  {
    accessorKey: "spentAt",
    header: "Date",
    cell: ({ row }) => (
      <div className="whitespace-nowrap">
        <span className="tabular-nums">{formatDate(row.original.spentAt)}</span>
        {/* The full amount is shown on the day it was paid, which is what
            left the bank. This says the expense also belongs to months
            it was not paid in, which is what the P&L acts on. */}
        {row.original.coversFrom && row.original.coversTo ? (
          <span className="block text-xs text-muted-foreground">
            covers {formatDate(row.original.coversFrom)} –{" "}
            {formatDate(row.original.coversTo)}
          </span>
        ) : null}
      </div>
    ),
  },
  {
    accessorKey: "categoryName",
    header: "Category",
    cell: ({ row }) =>
      row.original.categoryName ? (
        <Badge
          variant="secondary"
          className={softTone(row.original.categoryName)}
        >
          {row.original.categoryName}
        </Badge>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "supplierName",
    header: "Supplier",
    cell: ({ row }) =>
      row.original.supplierName ?? (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "note",
    header: "Note",
    cell: ({ row }) => (
      <span
        title={row.original.note ?? undefined}
        className="block max-w-64 truncate text-muted-foreground"
      >
        {row.original.note ?? "—"}
      </span>
    ),
  },
  {
    id: "receipt",
    header: "Receipt",
    cell: ({ row }) =>
      row.original.receiptUrl ? (
        <a
          href={row.original.receiptUrl}
          target="_blank"
          rel="noreferrer"
          // The row opens the edit dialog, so a receipt click must not
          // also do that.
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 text-sm underline underline-offset-4"
        >
          <Paperclip className="size-3.5" />
          View
        </a>
      ) : (
        <span className="text-muted-foreground">—</span>
      ),
  },
  {
    accessorKey: "amount",
    header: () => <span className="block text-right">Amount</span>,
    cell: ({ row }) => (
      <span className="block text-right font-medium tabular-nums">
        {money(row.original.amount)}
      </span>
    ),
  },
  {
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row }) =>
      canDelete ? (
        <div className="flex justify-end">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Expense actions"
                className="size-8 text-muted-foreground hover:text-foreground"
                onClick={(e) => e.stopPropagation()}
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => onDelete(row.original)}
              >
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null,
  },
];
