"use client";

import { useEffect, useMemo, useRef } from "react";
import createGlobe, { type Marker } from "cobe";
import { useTheme } from "next-themes";
import type { LiveView } from "../hooks/use-live-view";

type Location = LiveView["locations"][number];
type RGB = [number, number, number];

/** Nigeria faces the viewer when the globe is still. */
const NIGERIA: [number, number] = [9.1, 8.7];
/** Radians per frame: one slow turn in about 90 seconds at 60 fps. */
const SPIN = 0.0012;

/** cobe's rotation that brings a longitude to the front. */
const phiFor = (lng: number) => Math.PI - ((lng * Math.PI) / 180 - Math.PI / 2);

/**
 * A theme colour as cobe's 0–1 RGB. The theme's colours can be in any CSS
 * form (oklch included), so the browser resolves one by painting it.
 */
function themeRgb(className: string, fallback: RGB): RGB {
  try {
    const probe = document.createElement("span");
    probe.className = className;
    probe.style.display = "none";
    document.body.appendChild(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    const ctx = document.createElement("canvas").getContext("2d");
    if (!ctx) return fallback;
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  } catch {
    return fallback;
  }
}

/** Dot size grows with visitors, slowly, so one city can't swamp it. */
const markerSize = (visitors: number) =>
  Math.min(0.1, 0.035 + Math.sqrt(visitors) * 0.012);

/**
 * A slowly turning globe with a dot for each city that has visitors right
 * now. Starts facing Nigeria. Stops turning while the tab is in the
 * background, and stays still (facing Nigeria) for reduced motion. Drawn
 * with cobe (WebGL, ~5 KB) in the theme's colours.
 */
export function LiveGlobe({
  locations,
  size,
  className,
}: {
  locations: Location[];
  /** CSS pixels, square. */
  size: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markersRef = useRef<Marker[]>([]);
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  const markers = useMemo<Marker[]>(
    () =>
      locations
        .filter((l) => l.latitude != null && l.longitude != null)
        .map((l) => ({
          location: [l.latitude!, l.longitude!] as [number, number],
          size: markerSize(l.visitors),
        })),
    [locations],
  );
  // The animation loop reads the latest dots without restarting the globe.
  useEffect(() => {
    markersRef.current = markers;
  }, [markers]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let phi = phiFor(NIGERIA[1]);
    let globe: ReturnType<typeof createGlobe> | null = null;
    try {
      globe = createGlobe(canvas, {
        devicePixelRatio: dpr,
        width: size * dpr,
        height: size * dpr,
        phi,
        theta: 0.2,
        dark: dark ? 1 : 0,
        diffuse: dark ? 1.4 : 1.2,
        mapSamples: 16000,
        mapBrightness: dark ? 4 : 6,
        mapBaseBrightness: dark ? 0.05 : 0,
        baseColor: dark ? [0.35, 0.35, 0.4] : [0.93, 0.94, 0.96],
        markerColor: themeRgb("text-primary", [0.1, 0.35, 0.7]),
        glowColor: dark ? [0.15, 0.16, 0.2] : [0.94, 0.95, 0.98],
        markers: markersRef.current,
        opacity: 0.95,
      });
    } catch {
      return; // No WebGL: the card simply has no globe.
    }

    let frame = 0;
    const tick = () => {
      if (!document.hidden) {
        if (!still) phi += SPIN;
        globe!.update({ phi, markers: markersRef.current });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      globe?.destroy();
    };
  }, [size, dark]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={className}
      style={{ width: size, height: size, contain: "layout paint size" }}
    />
  );
}
