"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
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
    <div
      className={[
        "p-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(p)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">
            {fromMinor(p.paidOutMinor, p.currency)}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatPayoutDate(p.settlementDate)}
          </p>
        </div>
        <PayoutStatusBadge status={p.status} />
      </div>
      <p className="mt-2 text-xs text-muted-foreground">
        Sales {fromMinor(p.salesMinor, p.currency)} · Fees{" "}
        {fromMinor(p.feesMinor, p.currency)}
      </p>
    </div>
  );
}
