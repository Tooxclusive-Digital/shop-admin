"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * The AI Assistant's mark: a four-point star cut like a jewel, lit from the
 * top left, in SalesCenta blues, with a small orb beside it. The star is
 * the spark people already read as AI; the cut makes it ours. While the
 * assistant is thinking, the orb circles the star and light runs across
 * the facets.
 *
 * Drawn on a 100-unit grid: the star spans 82 units tall and 64 wide
 * around (50, 50), so it sits on the same optical size as the sidebar's
 * Phosphor icons at 20px.
 */

// Facets, each a triangle from the centre to a tip and a waist, shaded as
// if the light came from the top left.
const FACETS: { d: string; fill: string }[] = [
  { d: "M50 50L18.02 50L38.98 38.98Z", fill: "#b9e0ff" }, // left, upper
  { d: "M50 50L50 9L38.98 38.98Z", fill: "#7cc0ff" }, // top, left
  { d: "M50 50L50 9L61.02 38.98Z", fill: "#3f93ea" }, // top, right
  { d: "M50 50L81.98 50L61.02 38.98Z", fill: "#2f86e0" }, // right, upper
  { d: "M50 50L18.02 50L38.98 61.02Z", fill: "#1d6cc9" }, // left, lower
  { d: "M50 50L50 91L38.98 61.02Z", fill: "#145fba" }, // bottom, left
  { d: "M50 50L81.98 50L61.02 61.02Z", fill: "#0b4a9a" }, // right, lower
  { d: "M50 50L50 91L61.02 61.02Z", fill: "#073a7d" }, // bottom, right
];

const OUTLINE =
  "M50 9L61.02 38.98L81.98 50L61.02 61.02L50 91L38.98 61.02L18.02 50L38.98 38.98Z";

// The bright point where the ridges meet.
const SPARK =
  "M50 39.5L51.84 48.16L60.5 50L51.84 51.84L50 60.5L48.16 51.84L39.5 50L48.16 48.16Z";

export type AssistantMarkProps = {
  /** Rendered size in px (square). */
  size?: number;
  /**
   * `icon`: still, for the sidebar, buttons and inputs.
   * `hero`: floats in a soft light, with a slow glint; the page's centrepiece.
   */
  variant?: "icon" | "hero";
  /** The assistant is working on an answer: the orb circles, light runs. */
  thinking?: boolean;
  className?: string;
};

export function AssistantMark({
  size = 20,
  variant = "icon",
  thinking = false,
  className,
}: AssistantMarkProps) {
  // useId can hold characters that break url(#…) references.
  const id = `am${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const hero = variant === "hero";
  const animated = hero || thinking;

  const mark = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      overflow="visible"
      aria-hidden
      className={cn(
        "shrink-0",
        hero && !thinking && "assistant-mark-float",
        thinking && "assistant-mark-pulse",
        !hero && className,
      )}
    >
      <defs>
        <clipPath id={`${id}-cut`}>
          <path d={OUTLINE} />
        </clipPath>
        <radialGradient id={`${id}-orb`} cx="0.35" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#d9f0ff" />
          <stop offset="0.45" stopColor="#5aa9ff" />
          <stop offset="1" stopColor="#0b4a9a" />
        </radialGradient>
        {animated && (
          <linearGradient id={`${id}-glint`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0.38" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
            <stop offset="0.62" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {FACETS.map((facet) => (
        <path key={facet.d} d={facet.d} fill={facet.fill} />
      ))}

      {/* A hairline of light along the edges, only where it can be seen. */}
      {size >= 40 && (
        <path
          d={OUTLINE}
          fill="none"
          stroke="#fff"
          strokeOpacity="0.35"
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      )}

      <path d={SPARK} fill="#fff" opacity={size >= 40 ? 0.95 : 0.85} />

      {animated && (
        <g clipPath={`url(#${id}-cut)`}>
          <rect
            x="-10"
            y="-10"
            width="120"
            height="120"
            fill={`url(#${id}-glint)`}
            className={
              thinking ? "assistant-mark-glint-fast" : "assistant-mark-glint"
            }
          />
        </g>
      )}

      <g className={thinking ? "assistant-mark-orbit" : undefined}>
        <circle cx="81.98" cy="18.02" r="6.97" fill={`url(#${id}-orb)`} />
      </g>
    </svg>
  );

  if (!hero) return mark;

  // The hero sits in its own soft light, wider than the mark itself.
  return (
    <span
      className={cn(
        "relative inline-flex items-center justify-center",
        className,
      )}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(43,128,217,0.24),rgba(43,128,217,0.08)_55%,transparent)] dark:bg-[radial-gradient(closest-side,rgba(43,128,217,0.42),rgba(43,128,217,0.12)_55%,transparent)]"
        style={{ width: size * 2.6, height: size * 2.6 }}
      />
      <span className="relative">{mark}</span>
    </span>
  );
}
