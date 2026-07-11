import { Skeleton } from "@/shared/ui/skeleton";
import type { ConversionFunnel, FunnelStep } from "../hooks/use-web-insights";

const STEP_LABELS: Record<FunnelStep["step"], string> = {
  visits: "Visits",
  add_to_cart: "Added to cart",
  begin_checkout: "Started checkout",
  purchase: "Purchased",
};

export function ConversionFunnelCard({
  data,
  isLoading,
}: {
  data?: ConversionFunnel | null;
  isLoading?: boolean;
}) {
  if (isLoading) {
    return <Skeleton className="h-72 w-full rounded-xl" />;
  }

  const steps = data?.steps ?? [];
  const visits = steps[0]?.sessions ?? 0;

  if (!visits) {
    return (
      <div className="rounded-xl border p-6 text-center text-sm text-muted-foreground">
        No funnel data yet — funnel events appear once your storefront
        receives visits
      </div>
    );
  }

  return (
    <div className="rounded-xl border p-4">
      <div className="mb-3 flex items-center justify-between px-2 py-1">
        <div className="text-sm font-semibold text-muted-foreground">
          Conversion funnel
        </div>
        <span className="text-xs text-muted-foreground">
          {((data?.overallConversion ?? 0) * 100).toFixed(2)}% overall
        </span>
      </div>
      <div className="h-px bg-muted/40" />

      <div className="space-y-3 px-2 pt-3">
        {steps.map((s, i) => {
          const widthPct = visits > 0 ? (s.sessions / visits) * 100 : 0;
          return (
            <div key={s.step}>
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{STEP_LABELS[s.step]}</span>
                <span className="tabular-nums text-muted-foreground">
                  {s.sessions.toLocaleString()}
                  {i > 0 && (
                    <span className="ml-2 text-xs">
                      {(s.rateFromPrevious * 100).toFixed(1)}%
                    </span>
                  )}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full rounded-full bg-muted/40">
                <div
                  className="h-2 rounded-full bg-primary/70"
                  style={{ width: `${Math.max(widthPct, 1.5)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
