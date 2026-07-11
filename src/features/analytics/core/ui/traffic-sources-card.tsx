import { Skeleton } from "@/shared/ui/skeleton";
import type { TrafficSources } from "../hooks/use-web-insights";

export function TrafficSourcesCard({
  data,
  isLoading,
}: {
  data?: TrafficSources | null;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  if (!data?.sources?.length) {
    return (
      <div className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
        No traffic source data available
      </div>
    );
  }

  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between px-2 py-1">
        <div className="text-sm font-semibold text-muted-foreground">
          Traffic sources
        </div>
        <span className="text-xs text-muted-foreground">
          {data.total.toLocaleString()} visits
        </span>
      </div>
      <div className="h-px bg-muted/40" />

      <div className="divide-y">
        {data.sources.map((row) => (
          <div key={row.source} className="px-2 py-2.5">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="truncate font-medium">{row.source}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">
                {row.visits.toLocaleString()}
                <span className="ml-2 text-xs">
                  {(row.share * 100).toFixed(1)}%
                </span>
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-muted/40">
              <div
                className="h-1.5 rounded-full bg-primary/70"
                style={{ width: `${Math.max(row.share * 100, 2)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
