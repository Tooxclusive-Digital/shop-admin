"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { LiveView } from "../hooks/use-live-view";
import { LiveMap } from "./live-map";

/**
 * The Live view's map as a backdrop: behind Home's figures, on the right,
 * fading out towards the left so it never sits under the numbers that
 * lead the row. Live visitors pulse on it. Purely decorative: no dragging
 * or zooming, and hidden from screen readers.
 */
export function LiveMapBackdrop({
  locations,
  className,
}: {
  locations: LiveView["locations"];
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute overflow-hidden",
        // Fade in from the left and soften top and bottom.
        "[mask-image:linear-gradient(to_right,transparent,black_45%),linear-gradient(to_bottom,transparent,black_20%,black_80%,transparent)] [mask-composite:intersect]",
        className,
      )}
    >
      {size.width > 0 && size.height > 0 && (
        <LiveMap
          locations={locations}
          view="world"
          width={size.width}
          height={size.height}
          decorative
        />
      )}
    </div>
  );
}
