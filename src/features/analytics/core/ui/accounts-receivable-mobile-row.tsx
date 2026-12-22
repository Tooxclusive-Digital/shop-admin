"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
import { MobileListRow } from "@/shared/ui/mobile-list-row";
import { CustomerLink } from "@/features/customers/ui/customer-link";
import { useFormatMoney } from "@/shared/utils/format-money";
import type { AccountsReceivableRow } from "../../overview/types/commerce-analytics.type";

type Bucket = {
  label: string;
  minor: number;
  tone?: "amber" | "red" | "muted";
};

export function AccountsReceivableMobileRow({
  row,
  onRowClick,
}: DataTableMobileRowProps<AccountsReceivableRow>) {
  const r = row.original;
  const { fromMinor } = useFormatMoney();

  // Only show buckets that carry a balance — a row of dashes is noise on a
  // narrow screen.
  const buckets: Bucket[] = (
    [
      { label: "Current", minor: r.currentMinor, tone: "muted" },
      { label: "1–30", minor: r.d1to30Minor },
      { label: "31–60", minor: r.d31to60Minor },
      { label: "61–90", minor: r.d61to90Minor, tone: "amber" },
      { label: "90+", minor: r.d90PlusMinor, tone: "red" },
      { label: "No due date", minor: r.noDueDateMinor, tone: "muted" },
    ] satisfies Bucket[]
  ).filter((b) => b.minor > 0);

  const toneCls = (tone?: Bucket["tone"]) =>
    tone === "red"
      ? "text-red-600 font-semibold"
      : tone === "amber"
        ? "text-amber-600"
        : tone === "muted"
          ? "text-muted-foreground"
          : "text-foreground";

  return (
    <MobileListRow
      onClick={onRowClick && (() => onRowClick(r))}
      title={
        <CustomerLink customerId={r.customerId}>{r.customerName}</CustomerLink>
      }
      lines={[`${r.invoiceCount} invoice${r.invoiceCount === 1 ? "" : "s"}`]}
      amount={fromMinor(r.outstandingMinor)}
      status={<span className="text-[13px] text-muted-foreground">owing</span>}
      footer={
        buckets.length > 0 ? (
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
            {buckets.map((b) => (
              <span key={b.label} className="text-muted-foreground">
                {b.label}{" "}
                <span className={`tabular-nums ${toneCls(b.tone)}`}>
                  {fromMinor(b.minor)}
                </span>
              </span>
            ))}
          </div>
        ) : null
      }
    />
  );
}
