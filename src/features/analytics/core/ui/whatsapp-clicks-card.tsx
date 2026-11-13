import { pageLabelFromPath, displayPath } from "../libs/page-label";
import type { WhatsAppClicks } from "../hooks/use-web-insights";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel } from "./analytics-panel";

const count = (n: number) => new Intl.NumberFormat().format(n);
const percent = (r: number) =>
  new Intl.NumberFormat(undefined, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(r);

/**
 * Visits that went on to the store's WhatsApp, and the pages they went
 * from. A click opens WhatsApp; it doesn't mean a message was sent, so
 * this says "clicked", never "chats".
 */
export function WhatsAppClicksCard({
  data,
  isLoading,
}: {
  data?: WhatsAppClicks | null;
  isLoading?: boolean;
}) {
  return (
    <AnalyticsPanel
      title="WhatsApp clicks"
      description={
        data
          ? `${count(data.sessions)} ${data.sessions === 1 ? "visit" : "visits"} clicked through to WhatsApp · ${percent(data.rate)} of visits`
          : undefined
      }
      className="h-full"
    >
      {isLoading || !data ? (
        <div className="py-2">
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      ) : (
        <div className="divide-y">
          {data.pages.map((row) => (
            <div
              key={row.path}
              className="flex items-center justify-between gap-4 py-3"
            >
              <div className="flex min-w-0 items-center gap-2">
                <div className="shrink-0 text-sm font-medium">
                  {pageLabelFromPath(row.path)}
                </div>
                <div
                  className="truncate text-xs text-muted-foreground"
                  title={row.path}
                >
                  {displayPath(row.path)}
                </div>
              </div>
              <div className="flex shrink-0 gap-6 text-right">
                <div>
                  <div className="text-sm font-semibold">
                    {count(row.sessions)}
                  </div>
                  <div className="text-xs text-muted-foreground">Visits</div>
                </div>
                <div>
                  <div className="text-sm font-semibold">
                    {count(row.clicks)}
                  </div>
                  <div className="text-xs text-muted-foreground">Clicks</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </AnalyticsPanel>
  );
}
