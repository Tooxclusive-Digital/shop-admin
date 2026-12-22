"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { Payout } from "../types/payout.type";
import { formatPayoutDate, PayoutStatusBadge } from "./payout-columns";

export function PayoutsMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<Payout>) {
  const p = row.original;
  const { fromMinor } = useFormatMoney();

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(p))}
      title={formatPayoutDate(p.settlementDate)}
      lines={[
        `Sales ${fromMinor(p.salesMinor, p.currency)}`,
        `Fees ${fromMinor(p.feesMinor, p.currency)}`,
      ]}
      amount={fromMinor(p.paidOutMinor, p.currency)}
      status={<PayoutStatusBadge status={p.status} />}
    />
  );
}
