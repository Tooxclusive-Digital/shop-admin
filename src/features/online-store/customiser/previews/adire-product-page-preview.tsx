"use client";

import { ChevronLeft, ChevronRight, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PRODUCT_NOTE_ICONS } from "../editor/product-note-icons";
import { productPageOf } from "../helpers/product-page";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

const shape = "rounded-[2px] bg-muted";

function Row({ title }: { title: string }) {
  return (
    <div className="space-y-2.5 border-t pt-4">
      <div className="text-lg font-normal tracking-tight">{title}</div>
      <div className="grid grid-cols-4 gap-2" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={cn("aspect-4/5", shape)} />
        ))}
      </div>
    </div>
  );
}

/**
 * A sketch of Adire's product page: the photos and the product's own words
 * are plain shapes, and whatever the merchant writes here is written out.
 */
export function AdireProductPagePreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  breakpoint?: PreviewBreakpoint;
}) {
  const page = productPageOf(resolved, draft);
  const oneAtATime =
    (draft.pdpGalleryVariant ?? resolved.ui?.product?.galleryVariant) === "V3";
  const wide = breakpoint === "desktop";
  const notes = (page.notes ?? []).filter(
    (n) => n.title?.trim() || n.text?.trim(),
  );
  const guide =
    !!page.sizeGuide?.image?.src?.trim() || !!page.sizeGuide?.text?.trim();

  return (
    <div className="space-y-6 p-4">
      <div className={cn("grid gap-5", wide && "grid-cols-[1.35fr_1fr]")}>
        {!wide ? (
          <div className="flex gap-1.5 overflow-hidden" aria-hidden>
            <div className={cn("aspect-4/5 w-[88%] shrink-0", shape)} />
            <div className={cn("aspect-4/5 w-[88%] shrink-0", shape)} />
          </div>
        ) : oneAtATime ? (
          <div
            className={cn(
              "relative flex aspect-square items-end justify-end self-start",
              shape,
            )}
            aria-hidden
          >
            <div className="m-2 flex rounded-[2px] bg-background">
              <ChevronLeft className="m-1.5 size-4 text-muted-foreground" />
              <ChevronRight className="m-1.5 size-4" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-1.5 self-start" aria-hidden>
            <div className={cn("col-span-2 aspect-square", shape)} />
            <div className={cn("aspect-4/5", shape)} />
            <div className={cn("aspect-4/5", shape)} />
          </div>
        )}

        <div className="min-w-0 space-y-3">
          <div className="text-2xl font-normal tracking-tight">
            Product name
          </div>
          <div className={cn("h-3 w-1/4", shape)} aria-hidden />
          <div className="flex items-end justify-between gap-3">
            <div className="flex gap-1.5" aria-hidden>
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-7 w-9 rounded-[2px] border" />
              ))}
            </div>
            {guide ? (
              <span className="text-[11px] font-medium underline underline-offset-2">
                Size guide
              </span>
            ) : null}
          </div>
          <div className="rounded-[2px] bg-foreground py-2.5 text-center text-xs font-medium text-background">
            Add to bag
          </div>

          {notes.length || page.askShop !== false ? (
            <ul className="text-xs leading-snug">
              {notes.map((n, i) => {
                const { Icon } =
                  PRODUCT_NOTE_ICONS.find((x) => x.key === n.icon) ??
                  PRODUCT_NOTE_ICONS[PRODUCT_NOTE_ICONS.length - 1];
                return (
                  <li key={i} className="flex gap-2.5 border-b py-2.5">
                    <Icon className="mt-px size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 break-words">
                      {n.title?.trim() ? (
                        <span className="block font-medium">{n.title}</span>
                      ) : null}
                      {n.text?.trim() ? (
                        <span className="block text-muted-foreground">
                          {n.text}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
              {page.askShop !== false ? (
                <li className="flex gap-2.5 border-b py-2.5">
                  <MessageCircle
                    className="mt-px size-4 shrink-0"
                    aria-hidden
                  />
                  <span>
                    Have a question?{" "}
                    <span className="underline underline-offset-2">
                      Ask us here
                    </span>
                  </span>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </div>

      <Row title={page.suggestionsTitle?.trim() || "Goes well with"} />
      {page.recentlyViewed !== false ? <Row title="You looked at" /> : null}
    </div>
  );
}
