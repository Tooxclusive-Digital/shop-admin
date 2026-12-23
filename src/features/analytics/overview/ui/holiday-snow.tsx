"use client";

import * as React from "react";
import { useHolidaySnow } from "../hooks/use-holiday-snow";
import { startSnow } from "./holiday-snow-scene";

/**
 * Holiday snow for Home. It fills the first screen behind everything on the
 * page, scrolls away with it, and settles on whatever has `data-snow-ledge`.
 * Its parent needs `relative isolate` and holds those ledges; the insets undo
 * the page's own padding so it reaches the edges. Off with reduced motion, or
 * with the button beside the page's filters (HolidaySnowToggle).
 */
export function HolidaySnow() {
  const { inSeason, wanted } = useHolidaySnow();
  return inSeason && wanted ? <SnowCanvas /> : null;
}

function SnowCanvas() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return startSnow(canvas);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none absolute -top-[22px] -left-3 -z-10 h-[calc(100vh-44px)] w-[calc(100%+24px)] text-primary [--pile-foot:0.3] [--pile-top:0.12] motion-reduce:hidden sm:-left-5 sm:w-[calc(100%+40px)] dark:text-foreground dark:[--pile-foot:0.4] dark:[--pile-top:0.9] print:hidden"
    />
  );
}
