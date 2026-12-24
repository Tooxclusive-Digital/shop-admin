/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { isLsaHome } from "../editor/theme-parts";
import type { PreviewBreakpoint } from "../types/customiser.type";
import { MattressPagesPreview } from "./mattress-pages-preview";

/**
 * A schematic of the product page — deliberately not real product data.
 *
 * The three PDP settings all change *where things sit*, not what they
 * say, so a wireframe shows the difference more clearly than a rendered
 * product would: the merchant sees the thumbnail strip move, the
 * description block change sides, and the bottom section switch between
 * stacked and tabbed.
 */
/** Declared outside the component: defining these inline would recreate
 *  them on every render and reset their state. */
function Thumbs({ stacked }: { stacked: boolean }) {
  return (
    <div className={cn("flex gap-1.5", stacked ? "flex-row" : "flex-col")}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className={cn(
            "rounded bg-muted",
            stacked ? "h-8 w-8" : "h-9 w-9",
            i === 0 && "ring-2 ring-foreground/40",
          )}
        />
      ))}
    </div>
  );
}

function Bar({ w, h = "h-2" }: { w: string; h?: string }) {
  return <div className={cn("rounded bg-muted", h, w)} />;
}

export function ProductPagePreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: any;
  draft: any;
  breakpoint?: PreviewBreakpoint;
}) {
  const product = resolved?.ui?.product;

  const galleryVariant: string =
    draft.pdpGalleryVariant ?? product?.galleryVariant ?? "V1";
  const showInfoSections: boolean =
    draft.pdpShowInfoSections ??
    product?.productDetails?.showInfoSections ??
    false;
  const recommendationsVariant: string =
    draft.pdpRecommendationsVariant ??
    product?.recommendations?.variant ??
    "STACKED";

  const isMobile = breakpoint === "mobile";
  const lsa = isLsaHome(resolved?.meta?.themeKey);

  // Below md every gallery variant stacks the thumbnails under the main
  // image, so the left/right distinction only exists on wider screens —
  // showing it on the mobile preview would be a lie.
  const thumbsSide =
    isMobile || galleryVariant === "V3"
      ? "none"
      : galleryVariant === "V2"
        ? "right"
        : "left";

  const wireframe = (
    <div className="space-y-6 p-4">
      {/* Gallery + details */}
      <div className={cn("flex gap-4", isMobile ? "flex-col" : "flex-row")}>
        {/* Gallery */}
        <div
          className={cn(
            "flex gap-2",
            isMobile ? "w-full flex-col" : "w-1/2",
            thumbsSide === "right" && "flex-row-reverse",
          )}
        >
          {thumbsSide !== "none" && !isMobile ? (
            <Thumbs stacked={false} />
          ) : null}
          <div className="aspect-square flex-1 rounded bg-muted/60" />
          {isMobile && galleryVariant !== "V3" ? <Thumbs stacked /> : null}
        </div>

        {/* Details column */}
        <div className={cn("space-y-3", isMobile ? "w-full" : "w-1/2")}>
          <Bar w="w-3/4" h="h-3" />
          <Bar w="w-1/3" />
          <div className="h-8 w-full rounded bg-foreground/70" />

          {/* The description's placement is the whole point of the
              toggle, so it's the one block that's labelled. */}
          {showInfoSections && lsa ? (
            <div className="space-y-1.5 pt-2">
              <div className="flex gap-3 border-b">
                {["Why you’ll love it", "Details", "Care"].map((label, i) => (
                  <span
                    key={label}
                    className={cn(
                      "-mb-px pb-1 text-[11px] font-medium",
                      i === 0
                        ? "border-b-2 border-foreground/60"
                        : "text-muted-foreground",
                    )}
                  >
                    {label}
                  </span>
                ))}
              </div>
              <Bar w="w-full" />
              <Bar w="w-5/6" />
            </div>
          ) : showInfoSections ? (
            <div className="space-y-1.5 pt-2">
              {["Description", "Details", "Returns"].map((label) => (
                <div
                  key={label}
                  className="flex items-center justify-between rounded border px-2 py-1.5"
                >
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {label}
                  </span>
                  <span className="text-[11px] text-muted-foreground">+</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Below the gallery */}
      <div className="rounded border bg-muted/20 p-3">
        {showInfoSections ? (
          <>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Reviews
            </div>
            <div className="space-y-1.5">
              <Bar w="w-full" />
              <Bar w="w-2/3" />
            </div>
          </>
        ) : (
          <>
            <div className="mb-2 flex gap-4">
              <span className="border-b-2 border-foreground/60 pb-1 text-[11px] font-semibold text-foreground">
                Description
              </span>
              <span className="pb-1 text-[11px] text-muted-foreground">
                Reviews
              </span>
            </div>
            <div className="space-y-1.5">
              <Bar w="w-full" />
              <Bar w="w-5/6" />
            </div>
          </>
        )}
      </div>

      {/* Related / recently viewed */}
      <div className="space-y-2">
        {recommendationsVariant === "TABBED" ? (
          <div className="flex gap-3">
            <span className="border-b-2 border-foreground/60 pb-1 text-[11px] font-semibold text-foreground">
              Related
            </span>
            <span className="pb-1 text-[11px] text-muted-foreground">
              Recently viewed
            </span>
          </div>
        ) : (
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Related products
          </div>
        )}

        <div className="flex gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-14 flex-1 rounded bg-muted" />
          ))}
        </div>

        {/* Stacked shows both rails one after the other; tabbed swaps
            them behind the tabs above. */}
        {recommendationsVariant === "STACKED" ? (
          <>
            <div className="pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Recently viewed
            </div>
            <div className="flex gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 flex-1 rounded bg-muted" />
              ))}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );

  if (!lsa) return wireframe;
  return (
    <>
      <MattressPagesPreview
        resolved={resolved}
        draft={draft}
        stacked={isMobile}
      />
      {wireframe}
    </>
  );
}
