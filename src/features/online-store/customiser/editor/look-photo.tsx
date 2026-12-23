"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";

export type Dot = { key: number; label: string; x: number; y: number };

const within = (n: number) =>
  Math.round(Math.min(97, Math.max(3, n)) * 10) / 10;

const NUDGE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * The look's whole photo with a dot per product, to drag (or nudge with
 * the arrow keys) onto it. Positions are a share of the photo itself, not
 * of the box the storefront crops it to, so a dot stays on its product at
 * every screen size; `ratio` is what the storefront needs to work that out.
 */
export function LookPhoto({
  src,
  dots,
  onMove,
}: {
  src: string;
  dots: Dot[];
  onMove: (key: number, at: { x: number; y: number }, ratio: number) => void;
}) {
  const box = React.useRef<HTMLDivElement | null>(null);
  const [ratio, setRatio] = React.useState<number | null>(null);
  const [drag, setDrag] = React.useState<Dot | null>(null);

  const at = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return {
      x: within(((e.clientX - r.left) / r.width) * 100),
      y: within(((e.clientY - r.top) / r.height) * 100),
    };
  };

  return (
    <div
      ref={box}
      className="relative mx-auto w-full max-w-[320px] overflow-hidden rounded-md border bg-muted"
      style={{ aspectRatio: ratio ?? 1 }}
    >
      <AppImage
        fill
        sizes="320px"
        src={src}
        alt=""
        className="object-cover"
        onLoad={(e: React.SyntheticEvent<HTMLImageElement>) => {
          const { naturalWidth, naturalHeight } = e.currentTarget;
          if (naturalWidth && naturalHeight)
            setRatio(Math.round((naturalWidth / naturalHeight) * 1000) / 1000);
        }}
      />
      {ratio
        ? dots.map((dot) => {
            const { x, y } = drag?.key === dot.key ? drag : dot;
            return (
              <button
                key={dot.key}
                type="button"
                aria-label={`Move the dot for ${dot.label}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={cn(
                  "absolute grid size-8 -translate-1/2 touch-none cursor-grab place-items-center rounded-full border border-border bg-background text-xs font-semibold text-foreground shadow-md focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                  drag?.key === dot.key &&
                    "cursor-grabbing ring-2 ring-primary",
                )}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag(dot);
                }}
                onPointerMove={(e) => {
                  if (drag?.key === dot.key) setDrag({ ...dot, ...at(e) });
                }}
                onPointerUp={() => {
                  if (drag && (drag.x !== dot.x || drag.y !== dot.y))
                    onMove(dot.key, { x: drag.x, y: drag.y }, ratio);
                  setDrag(null);
                }}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => {
                  const by = NUDGE[e.key];
                  if (!by) return;
                  e.preventDefault();
                  onMove(
                    dot.key,
                    { x: within(dot.x + by[0]), y: within(dot.y + by[1]) },
                    ratio,
                  );
                }}
              >
                {dot.key + 1}
              </button>
            );
          })
        : null}
    </div>
  );
}
