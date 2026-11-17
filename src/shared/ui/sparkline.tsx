"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * A small trend line under a figure: its shape over the period, in a very
 * light tint of the figure's own colour, with a fainter fill beneath, so
 * it sits behind the number rather than competing with it (Tyler,
 * 2026-11-17). Opacity rather than a fixed light colour, so it stays a
 * tint in dark mode too. Plain SVG rather than a
 * chart library: it has no axes or tooltip, and Home draws five of them.
 * Nothing shows for fewer than two points or a period of zeros.
 */
export function Sparkline({
  values,
  color,
  className,
}: {
  values: number[];
  /** Any CSS colour, e.g. `var(--chart-2)`. */
  color: string;
  className?: string;
}) {
  const gradientId = useId();
  if (values.length < 2 || values.every((v) => !v)) return null;

  const width = 120;
  const height = 28;
  const pad = 2;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const points = values.map((v, i) => [
    (i / (values.length - 1)) * width,
    height - pad - ((v - min) / span) * (height - pad * 2),
  ]);
  const line = points
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      aria-hidden
      className={cn("h-7 w-full max-w-[140px] overflow-visible", className)}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.07} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path
        d={`${line} L${width},${height} L0,${height} Z`}
        fill={`url(#${gradientId})`}
      />
      <path
        d={line}
        fill="none"
        stroke={color}
        strokeOpacity={0.35}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
