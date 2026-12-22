"use client";

import { useRouter } from "next/navigation";
import { AlertTriangle, CircleCheck } from "lucide-react";
import { DataTable } from "@/shared/ui/data-table";
import { useFormatMoney } from "@/shared/utils/format-money";
import { Skeleton } from "@/shared/ui/skeleton";
import { accountsReceivableColumns } from "./accounts-receivable-columns";
import { AccountsReceivableMobileRow } from "./accounts-receivable-mobile-row";
import type { AccountsReceivable } from "../../overview/types/commerce-analytics.type";

function SummaryCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "amber";
}) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="text-[12px] font-medium text-muted-foreground">
        {label}
      </div>
      <div
        className={`mt-2 text-[16px] font-bold ${
          tone === "amber" ? "text-amber-600" : ""
        }`}
      >
        {value}
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

export function AccountsReceivableTable({
  data,
  isLoading,
}: {
  data?: AccountsReceivable;
  isLoading?: boolean;
}) {
  const router = useRouter();
  const { fromMinor } = useFormatMoney();

  if (isLoading || !data) {
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-[92px] w-full rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const { rows, totals } = data;

  const overdueMinor =
    totals.d1to30Minor +
    totals.d31to60Minor +
    totals.d61to90Minor +
    totals.d90PlusMinor;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <SummaryCard
          label="Total outstanding"
          value={fromMinor(totals.outstandingMinor, totals.currency)}
          hint={`${new Intl.NumberFormat().format(totals.invoiceCount)} unpaid invoice${
            totals.invoiceCount === 1 ? "" : "s"
          }`}
        />
        <SummaryCard
          label="Overdue"
          value={fromMinor(overdueMinor, totals.currency)}
          hint="past the invoice due date"
          tone="amber"
        />
        <SummaryCard
          label="Customers owing"
          value={new Intl.NumberFormat().format(totals.customerCount)}
          hint={`showing top ${rows.length} by amount`}
        />
      </div>

      {/* Most invoices carry no due date, so aging cannot classify them. Say so
          rather than letting the columns imply nothing is overdue. */}
      {totals.noDueDateMinor > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            {fromMinor(totals.noDueDateMinor, totals.currency)} sits on invoices
            with no due date recorded, so it cannot be aged. It is shown in the{" "}
            <span className="font-medium">No due date</span> column, not in
            Current or the overdue buckets.
          </span>
        </div>
      )}

      <DataTable
        columns={accountsReceivableColumns}
        data={rows}
        filterKey="customerName"
        filterPlaceholder="Search by customer…"
        disableRowSelection
        mobileRow={AccountsReceivableMobileRow}
        onRowClick={(r) => router.push(`/customers/${r.customerId}`)}
        canClickRow={(r) => !!r.customerId}
        emptyState={{
          icon: <CircleCheck />,
          title: "No outstanding balances",
          description: "Every issued invoice has been paid in full.",
        }}
      />
    </div>
  );
}
