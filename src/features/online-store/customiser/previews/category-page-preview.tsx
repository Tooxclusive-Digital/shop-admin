"use client";

import { cn } from "@/lib/utils";
import { isLsaHome } from "../editor/theme-parts";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

/** A few of the colours shoppers pick from, as the storefront draws them. */
const COLOURS = [
  ["Whites", "#FAFAF7"],
  ["Browns", "#A07F62"],
  ["Yellows", "#E3B33A"],
  ["Reds", "#A32A33"],
  ["Blues", "#2F5490"],
  ["Greens", "#4F7453"],
];

/**
 * A sketch of a category page. The setting changes the size of the
 * photos, which plain shapes show better than real products would.
 */
export function CategoryPagePreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  breakpoint?: PreviewBreakpoint;
}) {
  const large =
    draft.categoryLargePhotos ??
    resolved.pages?.collections?.ui?.largePhotos ??
    true;
  const lsa = isLsaHome(resolved.meta?.themeKey);
  const saved = resolved.pages?.collections?.ui;
  const colourRow =
    lsa && (draft.categoryColourRow ?? saved?.colourRow ?? true);
  const nearby = lsa && (draft.categoryNearby ?? saved?.nearby ?? true);
  const phone = breakpoint === "mobile";
  // lsahome keeps the laptop layout on a tablet.
  const wide = breakpoint === "desktop" || (lsa && !phone);

  // As the storefront lays them out: on a laptop a large photo takes two
  // columns and two rows, first on the left and then on the right. On a
  // phone it goes across the screen, and a tablet keeps them all even.
  const isLarge = (i: number) =>
    large && (wide || phone) && (i === 0 || i === 7);

  return (
    <div className="space-y-4 p-4">
      <div className="text-3xl font-normal tracking-tight">Category name</div>
      {colourRow ? (
        <div className="flex gap-x-4 gap-y-2 overflow-hidden text-[11px] sm:flex-wrap">
          <span className="font-semibold underline underline-offset-4">
            All
          </span>
          {COLOURS.map(([name, hex]) => (
            <span key={name} className="flex items-center gap-1.5">
              <span
                className="size-3.5 rounded-full ring-1 ring-foreground/20 ring-inset"
                style={{ backgroundColor: hex }}
              />
              {name}
            </span>
          ))}
        </div>
      ) : null}
      <div className="flex items-center justify-between border-y py-2 text-[11px] font-medium">
        <span>{lsa ? "24 products" : "Filter"}</span>
        <span>Sort by Featured</span>
      </div>
      <div
        className={cn("grid gap-3", wide ? "grid-cols-4" : "grid-cols-2")}
        aria-hidden
      >
        {Array.from({ length: large ? 10 : 8 }, (_, i) => (
          <div
            key={i}
            className={cn(
              "flex flex-col gap-1.5",
              isLarge(i) && phone && "col-span-2",
              isLarge(i) && wide && "col-span-2 row-span-2",
              isLarge(i) && wide && i === 7 && "col-start-3",
            )}
          >
            <div
              className={cn(
                "rounded bg-muted",
                isLarge(i) && wide ? "flex-1" : "aspect-4/5",
              )}
            />
            <div className="h-2 w-2/3 rounded bg-muted" />
            <div className="h-2 w-1/3 rounded bg-muted" />
          </div>
        ))}
      </div>
      {nearby ? (
        <div className="space-y-3 rounded bg-muted/60 p-3">
          <div className="text-lg tracking-tight">More categories</div>
          <div
            className={cn("grid gap-3", phone ? "grid-cols-2" : "grid-cols-4")}
            aria-hidden
          >
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="aspect-square rounded bg-background" />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
