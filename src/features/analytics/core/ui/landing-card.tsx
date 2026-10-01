"use client";

import type { LandingPageRow } from "../types/dashboard-analytics.type";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import { pageLabelFromPath, displayPath } from "../libs/page-label";

function fmtInt(n: number) {
  return new Intl.NumberFormat().format(Math.round(n));
}

export function LandingPagesCard({
  rows,
  isLoading,
}: {
  rows?: LandingPageRow[] | null;
  isLoading?: boolean;
}) {
  return (
    <AnalyticsPanel
      title="Landing pages"
      description="Where visits begin"
      action={{
        href: {
          pathname: "/analytics/pages",
          query: { tab: "landing-pages-for-analytics" },
        },
      }}
      flush
      className="h-full"
    >
      {isLoading ? (
        <div className="p-5">
          <Skeleton className="h-56 w-full rounded-lg" />
        </div>
      ) : !rows?.length ? (
        <PanelEmpty>No visits in this period yet.</PanelEmpty>
      ) : (
        <div className="divide-y">
          {rows.map((row, index) => {
            const label = pageLabelFromPath(row.path);

            return (
              <div
                key={index}
                className="flex items-center justify-between gap-4 px-5 py-3"
              >
                {/* Left */}
                <div className="min-w-0 max-w-sm flex items-center gap-4">
                  <div className="shrink-0 text-sm font-medium">{label}</div>
                  <div
                    className="truncate text-xs text-muted-foreground"
                    title={row.path}
                  >
                    {displayPath(row.path)}
                  </div>
                </div>

                {/* Right */}
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold">
                    {fmtInt(row.visits ?? 0)}
                  </div>
                  <div className="text-xs text-muted-foreground">Visits</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AnalyticsPanel>
  );
}
