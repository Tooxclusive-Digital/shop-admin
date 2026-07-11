"use client";

import { useState } from "react";
import { Skeleton } from "@/shared/ui/skeleton";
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
  "bg-[#9a9afe] dark:bg-[#533afd]",
  "bg-[#6f68fd] dark:bg-[#6f68fd]",
  "bg-[#533afd] dark:bg-[#9a9afe]",
  "bg-[#372a94] dark:bg-[#c3c3ff]",
];

const MIN_WIDTH_PCT = 4; // zero/near-zero stages stay visible as a collapse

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

  if (isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }

  const steps = data?.steps ?? [];
  const visits = steps[0]?.sessions ?? 0;

  if (!visits) {
    return (
      <div className="rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
        No funnel data yet — the funnel fills in once your storefront
        receives visits
      </div>
    );
  }

  const widthPct = (sessions: number) =>
    Math.max((sessions / visits) * 100, MIN_WIDTH_PCT);

  return (
    <div className="rounded-xl border bg-card p-4">
      <div className="mb-1 flex items-baseline justify-between px-2">
        <div className="text-sm font-semibold text-muted-foreground">
          Conversion funnel
        </div>
        <div className="text-xs text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground">
            {fmtPct(data?.overallConversion ?? 0, 2)}
          </span>{" "}
          overall conversion
        </div>
      </div>

      <div className="px-2 pt-2">
        {steps.map((s, i) => {
          const topW = i === 0 ? widthPct(s.sessions) : widthPct(steps[i - 1].sessions);
          const botW = widthPct(s.sessions);
          const clip = `polygon(${(100 - topW) / 2}% 0, ${(100 + topW) / 2}% 0, ${(100 + botW) / 2}% 100%, ${(100 - botW) / 2}% 100%)`;
          const dropOff = i > 0 ? 1 - s.rateFromPrevious : null;

          return (
            <div key={s.step}>
              {/* drop-off between stages */}
              {i > 0 && (
                <div className="flex h-6 items-center justify-center">
                  <span className="text-[11px] tabular-nums text-muted-foreground">
                    {dropOff !== null && dropOff > 0
                      ? `↓ ${fmtPct(dropOff)} drop-off`
                      : "↓ no drop-off"}
                  </span>
                </div>
              )}

              {/* stage label row */}
              <div className="mb-1 flex items-baseline justify-between">
                <span className="text-sm font-medium">
                  {STEP_LABELS[s.step]}
                </span>
                <span className="text-sm tabular-nums text-muted-foreground">
                  {s.sessions.toLocaleString()}
                  {i > 0 && (
                    <span className="ml-2 text-xs">
                      {fmtPct(s.rateFromPrevious)}
                    </span>
                  )}
                </span>
              </div>

              {/* funnel band */}
              <div
                className="relative"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
              >
                <div
                  className={`h-10 w-full transition-opacity ${STEP_CLASSES[i]} ${
                    hovered !== null && hovered !== i
                      ? "opacity-60"
                      : "opacity-100"
                  }`}
                  style={{ clipPath: clip }}
                />

                {hovered === i && (
                  <div className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
