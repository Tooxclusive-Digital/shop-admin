"use client";

import { formatOrderDate } from "@/features/orders/lib/order-date";
import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import type { Quote, QuoteStatus } from "../types/quote.type";
import { Badge } from "@/shared/ui/badge";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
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

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(q))}
      title={q.customerName || q.customerEmail || "No customer"}
      lines={[
        q.quoteNumber ?? q.id.slice(0, 8),
        q.createdAt && formatOrderDate(q.createdAt),
      ]}
      amount={money(Number(q.totalMinor ?? 0), q.currency)}
      status={<StatusBadge status={q.status} />}
    />
  );
}
