"use client";

import { Fragment, useState } from "react";
import { MoveRight } from "lucide-react";
import { Skeleton } from "@/shared/ui/skeleton";
import { AnalyticsPanel, PanelEmpty } from "./analytics-panel";
import type { ConversionFunnel, FunnelStep } from "../hooks/use-web-insights";

const STEP_LABELS: Record<FunnelStep["step"], string> = {
  visits: "Visits",
  add_to_cart: "Added to cart",
  begin_checkout: "Started checkout",
  purchase: "Purchased",
};

// Ordinal ramp on the brand hue — one hue, light→dark down the funnel.
// Both ramps validated (lightness monotone, ΔL gaps, ≥2:1 light end, single hue).
const STEP_CLASSES = [
  "bg-[#8fb8e0] dark:bg-[#003369]",
  "bg-[#0050a3] dark:bg-[#2b80d9]",
  "bg-[#003369] dark:bg-[#8fb8e0]",
  "bg-[#001a35] dark:bg-[#8fb8e0]",
];

const PLOT_HEIGHT = 160; // px
const MIN_BAR = 4; // zero/near-zero stages stay visible

function fmtPct(n: number, digits = 1) {
  return `${(n * 100).toFixed(digits)}%`;
}

export function ConversionFunnelCard({
  data,
  isLoading,
}: {
  data?: ConversionFunnel | null;
  isLoading?: boolean;
}) {
  const [hovered, setHovered] = useState<number | null>(null);

  const steps = data?.steps ?? [];
  const visits = steps[0]?.sessions ?? 0;

  if (isLoading || !visits) {
    return (
      <AnalyticsPanel
        title="Conversion funnel"
        description="From visit to purchase"
        className="h-full"
      >
        {isLoading ? (
          <Skeleton className="h-64 w-full rounded-lg" />
        ) : (
          <PanelEmpty>
            The funnel fills in once your storefront receives visits.
          </PanelEmpty>
        )}
      </AnalyticsPanel>
    );
  }

  const barHeight = (sessions: number) =>
    Math.max((sessions / visits) * PLOT_HEIGHT, MIN_BAR);

  return (
    <AnalyticsPanel
      title="Conversion funnel"
      description={
        <>
          <span className="font-semibold tabular-nums text-foreground">
            {fmtPct(data?.overallConversion ?? 0, 2)}
          </span>{" "}
          of visits ended in a purchase
        </>
      }
      className="h-full"
    >
      <div className="flex items-stretch px-2">
        {steps.map((s, i) => (
          <Fragment key={s.step}>
            {/* conversion between columns */}
            {i > 0 && (
              <div
                className="flex shrink-0 flex-col items-center justify-end pb-10"
                style={{ width: 56 }}
              >
                <div className="flex items-center gap-1 text-[11px] font-semibold tabular-nums text-muted-foreground">
                  <MoveRight className="h-3 w-3" />
                  {fmtPct(s.rateFromPrevious, s.rateFromPrevious < 0.1 ? 1 : 0)}
                </div>
              </div>
            )}

            {/* column */}
            <div
              className="relative flex min-w-0 flex-1 flex-col"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <div
                className="flex flex-col justify-end"
                style={{ height: PLOT_HEIGHT + 20 }}
              >
                <div className="mb-1 text-center text-sm font-semibold tabular-nums">
                  {s.sessions.toLocaleString()}
                </div>
                <div
                  className={`mx-auto w-full max-w-24 rounded-t-lg transition-opacity ${STEP_CLASSES[i]} ${
                    hovered !== null && hovered !== i
                      ? "opacity-60"
                      : "opacity-100"
                  }`}
                  style={{ height: barHeight(s.sessions) }}
                />
              </div>

              <div className="mt-2 border-t pt-2 text-center text-xs text-muted-foreground">
                {STEP_LABELS[s.step]}
              </div>

              {hovered === i && (
                <div className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
                  <div className="font-semibold">{STEP_LABELS[s.step]}</div>
                  <div className="mt-1 space-y-0.5 tabular-nums text-muted-foreground">
                    <div>{s.sessions.toLocaleString()} sessions</div>
                    <div>{fmtPct(s.sessions / visits)} of visits</div>
                    {i > 0 && (
                      <div>{fmtPct(s.rateFromPrevious)} of previous step</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Fragment>
        ))}
      </div>
    </AnalyticsPanel>
  );
}
