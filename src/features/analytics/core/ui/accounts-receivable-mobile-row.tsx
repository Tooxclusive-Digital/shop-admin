"use client";

import type { DataTableMobileRowProps } from "@/shared/ui/data-table";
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
    <div
      className={[
        "px-4 py-4",
        onRowClick ? "cursor-pointer active:bg-muted/40" : "",
      ].join(" ")}
      onClick={() => onRowClick?.(r)}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium" title={r.customerName}>
            <CustomerLink customerId={r.customerId}>
              {r.customerName}
            </CustomerLink>
          </div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">
            {r.invoiceCount} invoice{r.invoiceCount === 1 ? "" : "s"}
          </div>
        </div>

        <div className="shrink-0 text-right">
          <div className="text-sm font-semibold tabular-nums">
            {fromMinor(r.outstandingMinor)}
          </div>
          <div className="text-[10px] text-muted-foreground">owing</div>
        </div>
      </div>

      {buckets.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {buckets.map((b) => (
            <div key={b.label} className="text-[11px]">
              <span className="text-muted-foreground">{b.label}: </span>
              <span className={`tabular-nums ${toneCls(b.tone)}`}>
                {fromMinor(b.minor)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
