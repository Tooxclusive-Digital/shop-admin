"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useHolidaySnow } from "../hooks/use-holiday-snow";
import { startSnow } from "./holiday-snow-scene";

/**
 * Holiday snow for Home. It falls behind the first screen, scrolls away with
 * it, and settles only on the AI Assistant box, which has `data-snow-ledge`.
 * Its parent needs `relative isolate` and holds that box; the insets undo the
 * page's own padding so it reaches the edges. Off with reduced motion, or with
 * the button beside the page's filters (HolidaySnowToggle).
 */
export function HolidaySnow() {
  const { inSeason, wanted } = useHolidaySnow();
  return inSeason && wanted ? <SnowLayers /> : null;
}

/** Both layers fill the first screen, over the page's own padding. */
const LAYER =
  "pointer-events-none absolute -top-[22px] -left-3 h-[calc(100vh-44px)] w-[calc(100%+24px)] motion-reduce:hidden sm:-left-5 sm:w-[calc(100%+40px)] print:hidden";

function SnowLayers() {
  const behindRef = React.useRef<HTMLCanvasElement>(null);
  const inFrontRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const behind = behindRef.current;
    const inFront = inFrontRef.current;
    if (!behind || !inFront) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return startSnow(behind, inFront);
  }, []);

  return (
    <>
      <canvas
        ref={behindRef}
        aria-hidden
        className={cn(LAYER, "-z-10 text-primary dark:text-foreground")}
      />
      <canvas
        ref={inFrontRef}
        aria-hidden
        className={cn(
          LAYER,
          "z-1 text-background [--snow-foot:0.05] [--snow-grain:0.12] [--snow-shade:var(--primary)] [--snow-shadow:0.22]",
          "dark:text-foreground dark:[--snow-foot:0.08] dark:[--snow-grain:0.16] dark:[--snow-shadow:0]",
        )}
      />
    </>
  );
}
