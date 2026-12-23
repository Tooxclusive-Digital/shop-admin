"use client";

import { cn } from "@/lib/utils";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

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
  const phone = breakpoint === "mobile";
  const wide = breakpoint === "desktop";

  // As the storefront lays them out: on a laptop a large photo takes two
  // columns and two rows, first on the left and then on the right. On a
  // phone it goes across the screen, and a tablet keeps them all even.
  const isLarge = (i: number) =>
    large && !(breakpoint === "tablet") && (i === 0 || i === 7);

  return (
    <div className="space-y-4 p-4">
      <div className="text-3xl font-normal tracking-tight">Category name</div>
      <div className="flex items-center justify-between border-y py-2 text-[11px] font-medium">
        <span>Filter</span>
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
    </div>
  );
}
