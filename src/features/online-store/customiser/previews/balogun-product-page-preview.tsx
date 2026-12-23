"use client";

import { cn } from "@/lib/utils";
import { PRODUCT_NOTE_ICONS } from "../editor/product-note-icons";
import { productPageOf } from "../helpers/product-page";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

const shape = "rounded-lg bg-muted";
const primary = {
  backgroundColor: "hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary-foreground))",
};

function Row({ title }: { title: string }) {
  return (
    <div className="space-y-2.5">
      <div className="text-lg font-bold tracking-tight">{title}</div>
      <div className="grid grid-cols-5 gap-2" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={cn("aspect-5/6", shape)} />
        ))}
      </div>
    </div>
  );
}

/**
 * A sketch of Balogun's product page: plain shapes for the product, and
 * whatever the merchant writes here written out.
 */
export function BalogunProductPagePreview({
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  breakpoint?: PreviewBreakpoint;
}) {
  const page = productPageOf(resolved, draft);
  const wide = breakpoint === "desktop";
  const notes = (page.notes ?? []).filter(
    (n) => n.title?.trim() || n.text?.trim(),
  );
  const guide =
    !!page.sizeGuide?.image?.src?.trim() || !!page.sizeGuide?.text?.trim();

  return (
    <div className="space-y-6 p-4">
      <div className={cn("grid gap-4", wide && "grid-cols-[1.2fr_0.8fr_1fr]")}>
        <div className="flex gap-2 self-start" aria-hidden>
          {wide ? (
            <div className="w-9 shrink-0 space-y-1.5">
              {[0, 1, 2].map((i) => (
                <div key={i} className={cn("aspect-5/6", shape)} />
              ))}
            </div>
          ) : null}
          <div className={cn("aspect-4/5 flex-1", shape)} />
        </div>

        <div className={cn("min-w-0 space-y-3", !wide && "order-last")}>
          <div className="text-2xl font-extrabold tracking-tight">
            Product name
          </div>
          <div className="space-y-1.5" aria-hidden>
            <div className={cn("h-2.5", shape)} />
            <div className={cn("h-2.5 w-3/4", shape)} />
          </div>
          <div className="text-xs font-bold">At a glance</div>
          {page.askShop !== false ? (
            <div className="text-xs font-semibold underline underline-offset-2">
              Ask the shop about this
            </div>
          ) : null}
        </div>

        <div className="min-w-0 space-y-3 self-start rounded-xl bg-muted/60 p-4">
          <div className="h-6 w-1/2 rounded bg-foreground/15" aria-hidden />
          <div className="flex items-end justify-between text-[11px] font-semibold">
            <span>Size</span>
            {guide ? (
              <span className="underline underline-offset-2">Size guide</span>
            ) : null}
          </div>
          <div className="grid grid-cols-4 gap-1.5" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-7 rounded-md border bg-white" />
            ))}
          </div>
          <div
            className="rounded-lg py-2.5 text-center text-xs font-bold"
            style={primary}
          >
            Add to cart
          </div>
          <div className="rounded-lg border bg-white py-2.5 text-center text-xs font-semibold">
            Buy it now
          </div>
          {notes.length ? (
            <ul className="space-y-2.5 border-t pt-3 text-xs leading-snug">
              {notes.map((n, i) => {
                const { Icon } =
                  PRODUCT_NOTE_ICONS.find((x) => x.key === n.icon) ??
                  PRODUCT_NOTE_ICONS[PRODUCT_NOTE_ICONS.length - 1];
                return (
                  <li key={i} className="flex gap-2.5">
                    <Icon className="mt-px size-4 shrink-0" aria-hidden />
                    <span className="min-w-0 break-words">
                      {n.title?.trim() ? (
                        <span className="block font-semibold">{n.title}</span>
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
            </ul>
          ) : null}
        </div>
      </div>

      <Row title={page.suggestionsTitle?.trim() || "You may also like"} />
      {page.recentlyViewed !== false ? <Row title="You looked at" /> : null}
    </div>
  );
}
