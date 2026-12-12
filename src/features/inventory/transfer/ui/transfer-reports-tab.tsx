"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { useReportCatalogue } from "@/features/reports/hooks/use-reports";
import { ReportCard } from "@/features/reports/ui/report-card";

/**
 * The stock reports a business moving stock between locations needs, on
 * the Transfers page, for merchants who don't get the reports hub.
 *
 * Like the Expenses page's Reports tab (ExpenseReportsTab): the reports
 * are the hub's own pages, only the door differs, so `backTo` returns
 * here rather than to a hub they can't otherwise reach. Listed by key,
 * in the order someone checking on transfers reads them: what's on the
 * road, how transfers went, then where stock went overall.
 */
const KEYS = ["stock_in_transit", "transfer_summary", "stock_period"];

const BACK_TO = {
  href: "/inventory/transfers?tab=reports",
  label: "Transfers",
};

export function TransferReportsTab() {
  const { data, isLoading } = useReportCatalogue();

  // The catalogue holds only what this person may run.
  const reports = KEYS.map((key) =>
    data?.reports.find((r) => r.key === key),
  ).filter((r) => r !== undefined);

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {KEYS.map((key) => (
          <Skeleton key={key} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No reports are available.</p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {reports.map((r) => (
        <ReportCard key={r.key} report={r} backTo={BACK_TO} />
      ))}
    </div>
  );
}
