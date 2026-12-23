"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Tiny schematic previews so merchants pick a layout by picture, not by
 * words like "rail" or "tabbed". Mirrors the picker used in the mobile
 * app's lite customiser (features/storefront/ui/customiser-lite-screen.tsx).
 */
function LayoutDiagram({
  kind,
  active,
}: {
  kind:
    | "rail"
    | "grid"
    | "names"
    | "stacked"
    | "tabs"
    | "galleryThumbsLeft"
    | "galleryThumbsRight"
    | "gallerySingle"
    | "galleryWall";
  active: boolean;
}) {
  const dot = cn(
    "transition-colors duration-200",
    active ? "bg-primary" : "bg-border",
  );
  switch (kind) {
    case "rail":
      return (
        <div className="flex gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={cn("size-3.5 rounded-full", dot)} />
          ))}
        </div>
      );
    case "grid":
      return (
        <div className="grid w-8 grid-cols-2 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={cn("size-3.5 rounded-sm", dot)} />
          ))}
        </div>
      );
    case "names":
      return (
        <div className="flex w-16 flex-wrap gap-1">
          {["w-7", "w-8", "w-9", "w-6"].map((w) => (
            <div key={w} className={cn("h-3 rounded-sm", w, dot)} />
          ))}
        </div>
      );
    case "stacked":
      return (
        <div className="w-14 space-y-1">
          {[0, 1, 2].map((i) => (
            <div key={i} className={cn("h-2 rounded-sm", dot)} />
          ))}
        </div>
      );
    // Product gallery layouts. The three differ by where the thumbnail
    // strip sits (or whether there is one at all), so the diagram shows
    // the strip's position rather than naming it.
    case "galleryThumbsLeft":
      return (
        <div className="flex items-center gap-1">
          <div className="space-y-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className={cn("size-2 rounded-sm", dot)} />
            ))}
          </div>
          <div className={cn("h-9 w-9 rounded-sm", dot)} />
        </div>
      );
    case "galleryThumbsRight":
      return (
        <div className="flex items-center gap-1">
          <div className={cn("h-9 w-9 rounded-sm", dot)} />
          <div className="space-y-1">
            {[0, 1, 2].map((i) => (
              <div key={i} className={cn("size-2 rounded-sm", dot)} />
            ))}
          </div>
        </div>
      );
    // Every photo at once, one large and the rest two to a row.
    case "galleryWall":
      return (
        <div className="grid w-9 grid-cols-2 gap-0.5">
          <div className={cn("col-span-2 h-5 rounded-sm", dot)} />
          <div className={cn("h-3.5 rounded-sm", dot)} />
          <div className={cn("h-3.5 rounded-sm", dot)} />
        </div>
      );
    case "gallerySingle":
      return <div className={cn("h-9 w-14 rounded-sm", dot)} />;
    case "tabs":
      return (
        <div className="w-14 space-y-1">
          <div className="flex gap-1">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-sm transition-colors duration-200",
                  active
                    ? i === 0
                      ? "bg-primary"
                      : "bg-primary/30"
                    : cn("bg-border", i === 0 && "bg-muted-foreground/40"),
                )}
              />
            ))}
          </div>
          <div className={cn("h-4 rounded-sm", dot)} />
        </div>
      );
  }
}

export function LayoutChoiceCards<T extends string>({
  options,
  value,
  onChange,
}: {
  options: {
    value: T;
    label: string;
    diagram: React.ComponentProps<typeof LayoutDiagram>["kind"];
  }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-2">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              "flex flex-1 flex-col items-center gap-2 rounded-lg border bg-muted/20 p-3",
              "transition-all duration-200 ease-out hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-sm",
              "active:translate-y-0 active:scale-[0.98]",
              active && "border-primary bg-primary/5 shadow-sm scale-[1.02]",
            )}
          >
            <LayoutDiagram kind={opt.diagram} active={active} />
            <span
              className={cn(
                "text-xs font-medium text-muted-foreground transition-colors duration-200",
                active && "text-primary",
              )}
            >
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
