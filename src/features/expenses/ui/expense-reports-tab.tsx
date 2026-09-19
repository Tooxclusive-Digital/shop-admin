"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { useReportCatalogue } from "@/features/reports/hooks/use-reports";
import { ReportCard } from "@/features/reports/ui/report-card";

/**
 * The finance reports, for merchants who do not get the reports hub.
 *
 * Reports is an Enterprise section — receivables, tax and payment
 * reconciliation are desk work for a finance team. But three of them
 * are not: Profit & Loss and the two expense breakdowns answer "am I
 * making money", which is the question everyone recording an expense is
 * already asking. Rather than keep a whole hub visible for three cards,
 * they live here, next to the expenses they summarise.
 *
 * The reports themselves are untouched — same route, same page, same
 * data. Only the door is different, so `backTo` sends the merchant back
 * to Expenses rather than to a hub they cannot otherwise reach.
 */
const BACK_TO = { href: "/sales/expenses?tab=reports", label: "Expenses" };

export function ExpenseReportsTab() {
  const { data, isLoading } = useReportCatalogue();

  // Filtered by group rather than by a list of keys: a finance report
  // added to the registry later should appear here without this file
  // needing to know its name.
  const reports = (data?.reports ?? []).filter((r) => r.group === "expenses");

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full" />
        ))}
      </div>
    );
  }

  if (reports.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No reports are available.
      </p>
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
