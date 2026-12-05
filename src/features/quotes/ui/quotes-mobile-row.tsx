"use client";

import * as React from "react";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Quote, QuoteStatus } from "../types/quote.type";
import { Badge } from "@/shared/ui/badge";
import { QuoteDetailsSheet } from "./quote-details-sheet";
import { useFormatMoney } from "@/shared/utils/format-money";
import {
  getQuoteStatusLabel,
  getQuoteStatusVariant,
} from "@/shared/lib/status-variants";

function StatusBadge({ status }: { status: QuoteStatus }) {
  return (
    <Badge variant={getQuoteStatusVariant(status)}>
      {getQuoteStatusLabel(status)}
    </Badge>
  );
}

export function QuotesMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Quote>) {
  const q = row.original;
  const { money } = useFormatMoney();

  const created = q.createdAt ? new Date(q.createdAt).toLocaleString() : "—";

  return (
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(q)}
    >
      {/* Top row: quote number + customer (email under it, if any) + actions */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-primary">
            {q.quoteNumber ?? q.id.slice(0, 8)}
          </div>
          <div className="font-medium truncate">
            <CustomerLink customerId={q.customerId}>
              {q.customerName}
            </CustomerLink>
          </div>
          {q.customerEmail && (
            <div className="truncate text-xs text-muted-foreground">
              {q.customerEmail}
            </div>
          )}
        </div>

        {/* Use the same action UI as desktop */}
        <div
          className="shrink-0"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <QuoteDetailsSheet quoteId={q.id} />
        </div>
      </div>

      {/* Meta rows */}
      <div className="mt-3 space-y-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Total</span>
          <span className="text-sm font-medium tabular-nums">
            {money(Number(q.totalMinor ?? 0), q.currency)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Status</span>
          <span className="text-sm font-medium">
            <StatusBadge status={q.status} />
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">Created</span>
          <span className="text-sm font-medium text-right">{created}</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-muted-foreground">ID</span>
          <span className="text-sm font-medium truncate max-w-[60%]">
            {q.id}
          </span>
        </div>
      </div>
    </div>
  );
}
