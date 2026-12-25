"use client";

import { Globe } from "lucide-react";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import { Skeleton } from "@/shared/ui/skeleton";
import type { TrafficSources } from "../hooks/use-web-insights";
import { sourceColor } from "@/shared/config/channel-colors";

/**
 * Where visits came from, as a ranked list: each source with its visits,
 * its share, and one thin bar. It replaces an unlabelled bar chart in six
 * colours with a legend underneath, which made the reader match colours
 * to names to learn what a list says directly.
 */
export function TrafficSourcesCard({
  data,
  isLoading,
}: {
  data?: TrafficSources | null;
  isLoading?: boolean;
}) {
  if (isLoading || !data?.sources?.length) {
    return (
      <AnalyticsPanel title="Traffic sources" className="h-full">
        {isLoading ? (
          <Skeleton className="h-64 w-full rounded-lg" />
        ) : (
          <PanelEmpty icon={<Globe />}>
            No visits in this period yet.
          </PanelEmpty>
        )}
      </AnalyticsPanel>
    );
  }

  const fmt = new Intl.NumberFormat();

  return (
    <AnalyticsPanel
      title="Traffic sources"
      description={`${fmt.format(data.total)} ${data.total === 1 ? "visit" : "visits"}. Robots aren’t counted.`}
      className="h-full"
    >
      <ul className="space-y-3.5">
        {data.sources.map((row) => {
          const share = data.total > 0 ? row.visits / data.total : 0;
          return (
            <li key={row.source}>
              <div className="flex items-baseline justify-between gap-4 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-full"
                    style={{ backgroundColor: sourceColor(row.source) }}
                  />
                  <span className="truncate">{row.source}</span>
                </span>
                <span className="shrink-0 tabular-nums">
                  <span className="font-medium">{fmt.format(row.visits)}</span>
                  <span className="ml-2 inline-block w-10 text-right text-xs text-muted-foreground">
                    {(share * 100).toFixed(0)}%
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                {/* Each source in its own colour, the social ones as on the
                    orders list (channel-colors.ts). */}
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${Math.min(share * 100, 100)}%`,
                    backgroundColor: sourceColor(row.source),
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </AnalyticsPanel>
  );
}
