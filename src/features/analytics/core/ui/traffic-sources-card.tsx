"use client";

import { useState } from "react";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import { Skeleton } from "@/shared/ui/skeleton";
import type { TrafficSources } from "../hooks/use-web-insights";

function fmtPctSigned(p: number | null) {
  if (p === null) return "new";
  const sign = p > 0 ? "+" : "";
  return `${sign}${(p * 100).toFixed(0)}%`;
}

export function TrafficSourcesCard({
  data,
  isLoading,
}: {
  data?: TrafficSources | null;
  isLoading?: boolean;
}) {
  const [hovered, setHovered] = useState<string | null>(null);

  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  if (!data?.sources?.length) {
    return (
      <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
        No traffic source data available for this period
      </div>
    );
  }

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-1 flex items-baseline justify-between px-2">
        <div className="text-sm font-semibold text-muted-foreground">
          Traffic sources
        </div>
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground">
            {data.total.toLocaleString()}
          </span>{" "}
          visits
        </div>
      </div>

      <div className="px-2 pt-2">
        {data.sources.map((row) => {
          const isHovered = hovered === row.source;
          const delta = row.changePct;
          const deltaGood = delta !== null && delta > 0;
          const deltaBad = delta !== null && delta < 0;

          return (
            <div
              key={row.source}
              className="relative py-2"
              onMouseEnter={() => setHovered(row.source)}
              onMouseLeave={() => setHovered(null)}
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-medium">
                  {row.source}
                </span>
                <span className="flex shrink-0 items-baseline gap-2">
                  <span
                    className={`flex items-center gap-0.5 text-xs font-semibold ${
                      deltaGood
                        ? "text-emerald-600 dark:text-emerald-400"
                        : deltaBad
                          ? "text-red-600 dark:text-red-400"
                          : "text-muted-foreground"
                    }`}
                  >
                    {deltaGood && <ArrowUpRight className="h-3 w-3" />}
                    {deltaBad && <ArrowDownRight className="h-3 w-3" />}
                    {fmtPctSigned(delta)}
                  </span>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {row.visits.toLocaleString()}
                  </span>
                </span>
              </div>

              <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted/40">
                <div
                  className={`h-1.5 rounded-full bg-[#0050a3] transition-opacity dark:bg-[#2b80d9] ${
                    hovered !== null && !isHovered
                      ? "opacity-50"
                      : "opacity-100"
                  }`}
                  style={{ width: `${Math.max(row.share * 100, 1.5)}%` }}
                />
              </div>

              {isHovered && (
                <div className="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                  <div className="font-semibold">{row.source}</div>
                  <div className="mt-1 space-y-0.5 tabular-nums text-muted-foreground">
                    <div>{row.visits.toLocaleString()} visits</div>
                    <div>{(row.share * 100).toFixed(1)}% of traffic</div>
                    <div>
                      {row.previousVisits.toLocaleString()} previous period
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
