"use client";

import { AlertTriangle } from "lucide-react";
import { formatFromMinorNGN } from "@/shared/utils/format-to-naira";
import { Skeleton } from "@/shared/ui/skeleton";
import type { AccountsReceivable } from "../../overview/types/commerce-analytics.type";

function Money({ minor, dim }: { minor: number; dim?: boolean }) {
  if (!minor) return <span className="text-muted-foreground">—</span>;
  return (
    <span className={dim ? "text-muted-foreground" : undefined}>
      {formatFromMinorNGN(minor, "NGN")}
    </span>
  );
}

export function AccountsReceivableTable({
  data,
  isLoading,
}: {
  data?: AccountsReceivable;
  isLoading?: boolean;
}) {
  if (isLoading || !data) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  const { rows, totals } = data;

  if (!rows.length) {
    return (
      <div className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
        No outstanding balances
      </div>
    );
  }

  const overdueMinor =
    totals.d1to30Minor +
    totals.d31to60Minor +
    totals.d61to90Minor +
    totals.d90PlusMinor;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground">
            Total outstanding
          </div>
          <div className="mt-2 text-[16px] font-bold">
            {formatFromMinorNGN(totals.outstandingMinor, "NGN")}
          </div>
          <div className="mt-1 text-[10px] text-muted-foreground">
            {new Intl.NumberFormat().format(totals.invoiceCount)} unpaid invoice
            {totals.invoiceCount === 1 ? "" : "s"}
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground">
            Overdue
          </div>
          <div className="mt-2 text-[16px] font-bold text-amber-600">
            {formatFromMinorNGN(overdueMinor, "NGN")}
          </div>
          <div className="mt-1 text-[10px] text-muted-foreground">
            past the invoice due date
          </div>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <div className="text-[11px] font-medium text-muted-foreground">
            Customers owing
          </div>
          <div className="mt-2 text-[16px] font-bold">
            {new Intl.NumberFormat().format(rows.length)}
          </div>
          <div className="mt-1 text-[10px] text-muted-foreground">
            showing top {rows.length} by amount
          </div>
        </div>
      </div>

      {/* Most invoices carry no due date, so aging cannot classify them. Say so
          rather than letting the columns imply nothing is overdue. */}
      {totals.noDueDateMinor > 0 && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-muted-foreground">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
          <span>
            {formatFromMinorNGN(totals.noDueDateMinor, "NGN")} sits on invoices
            with no due date recorded, so it cannot be aged. It is shown in the{" "}
            <span className="font-medium">No due date</span> column, not in
            Current or the overdue buckets.
          </span>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="px-4 py-2.5 font-medium">Customer</th>
              <th className="px-4 py-2.5 text-right font-medium">Owing</th>
              <th className="px-4 py-2.5 text-right font-medium">Current</th>
              <th className="px-4 py-2.5 text-right font-medium">1–30</th>
              <th className="px-4 py-2.5 text-right font-medium">31–60</th>
              <th className="px-4 py-2.5 text-right font-medium">61–90</th>
              <th className="px-4 py-2.5 text-right font-medium">90+</th>
              <th className="px-4 py-2.5 text-right font-medium">
                No due date
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((r) => (
              <tr
                key={r.customerId ?? r.customerName}
                className="hover:bg-muted/40"
              >
                <td className="max-w-[220px] px-4 py-2.5">
                  <div className="truncate font-medium" title={r.customerName}>
                    {r.customerName}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {r.invoiceCount} invoice{r.invoiceCount === 1 ? "" : "s"}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                  {formatFromMinorNGN(r.outstandingMinor, "NGN")}
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  <Money minor={r.currentMinor} dim />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  <Money minor={r.d1to30Minor} />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  <Money minor={r.d31to60Minor} />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums text-amber-600">
                  <Money minor={r.d61to90Minor} />
                </td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums text-red-600">
                  <Money minor={r.d90PlusMinor} />
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">
                  <Money minor={r.noDueDateMinor} dim />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t bg-muted/30 text-xs font-semibold">
              <td className="px-4 py-2.5">Total (all customers)</td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                {formatFromMinorNGN(totals.outstandingMinor, "NGN")}
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.currentMinor} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.d1to30Minor} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.d31to60Minor} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.d61to90Minor} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.d90PlusMinor} />
              </td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                <Money minor={totals.noDueDateMinor} />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
