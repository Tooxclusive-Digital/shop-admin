"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { facts, MobileListRow } from "@/shared/ui/mobile-list-row";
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
  onRowClick,
}: DataTableMobileRowProps<PayoutTransaction>) {
  const t = row.original;
  const { fromMinor } = useFormatMoney();
  const currency = (table.options.meta as { currency?: string } | undefined)
    ?.currency;

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(t))}
      title={<PayoutOrderLink t={t} />}
      lines={[
        facts(paidAtLabel(t.paidAt), channelLabel(t.channel)),
        facts(
          `Paid ${fromMinor(t.amountMinor, currency)}`,
          `Fees ${fromMinor(totalFeesMinor(t), currency)}`,
        ),
      ]}
      amount={fromMinor(t.merchantMinor, currency)}
    />
  );
}
