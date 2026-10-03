"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { PayoutTransaction } from "../types/payout.type";
import {
  channelLabel,
  paidAtLabel,
  PayoutOrderLink,
  totalFeesMinor,
} from "./payout-transaction-columns";

// Currency isn't on the row, so the table passes it through meta.
export function PayoutTransactionMobileRow({
  row,
  table,
}: DataTableMobileRowProps<PayoutTransaction>) {
  const t = row.original;
  const { fromMinor } = useFormatMoney();
  const currency = (table.options.meta as { currency?: string } | undefined)
    ?.currency;
  const method = channelLabel(t.channel);

  return (
    <div className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <PayoutOrderLink t={t} />
          <p className="text-xs text-muted-foreground">
            {paidAtLabel(t.paidAt)}
            {method ? ` · ${method}` : ""}
          </p>
        </div>
        <p className="text-sm font-semibold tabular-nums">
          {fromMinor(t.merchantMinor, currency)}
        </p>
      </div>
      <p className="mt-2 text-xs text-muted-foreground tabular-nums">
        Paid {fromMinor(t.amountMinor, currency)} · Fees{" "}
        {fromMinor(totalFeesMinor(t), currency)}
      </p>
    </div>
  );
}
