"use client";

import { Skeleton } from "@/shared/ui/skeleton";
import { useReportCatalogue } from "../hooks/use-reports";
import { ReportCard } from "./report-card";

/**
 * A page's own reports, as cards, for its Reports tab (useReportsTab).
 * The reports are the hub's own pages; only the door differs, so
 * `backTo` returns to this tab rather than to a hub the merchant can't
 * otherwise reach. Listed in the order given.
 */
export function ReportShortcuts({
  keys,
  backTo,
}: {
  keys: readonly string[];
  backTo: { href: string; label: string };
}) {
  const { data, isLoading } = useReportCatalogue();

  // The catalogue holds only what this person may run.
  const reports = keys
    .map((key) => data?.reports.find((r) => r.key === key))
    .filter((r) => r !== undefined);

  if (isLoading) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {keys.map((key) => (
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
        <ReportCard key={r.key} report={r} backTo={backTo} />
      ))}
    </div>
  );
}
