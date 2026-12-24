/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import { hubNow } from "../helpers/mattress-hub-words";
import { mattressPagesOf } from "../helpers/mattress-pages";
import { useShopPicture } from "../hooks/use-shop-picture";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

const dark = {
  backgroundColor: "hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary-foreground))",
};

/** The top of each mattress page, how the mattresses compare, and their
 *  category page. Price, stock and reviews are the product's, so they stay
 *  out of it. */
export function MattressPagesPreview({
  resolved,
  draft,
  stacked,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  stacked: boolean;
}) {
  const shopPicture = useShopPicture();
  const { range, mattresses } = mattressPagesOf(resolved, draft);
  const shown = mattresses.filter((m) => m.page.enabled !== false);
  const hub = hubNow(range.hub);
  if (!shown.length) return null;

  // Each names its facts itself, so a line one of them lacks stays empty.
  const labels = [
    ...new Set(
      shown.flatMap((m) => (m.page.facts ?? []).map((f: any) => f.label)),
    ),
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-4 border-b p-4">
      {shown.map(({ slug, page }) => {
        const src = shopPicture(page.hero?.src);
        const isDark = page.look === "dark";
        return (
          <div
            key={slug}
            className={cn(
              "flex overflow-hidden rounded-xs",
              stacked ? "flex-col-reverse" : "h-44",
              !isDark && "bg-muted/60",
            )}
            style={isDark ? dark : undefined}
          >
            <div className="flex flex-1 flex-col justify-center gap-1.5 p-4">
              <div className="text-xl leading-tight">{page.name}</div>
              <div className="text-xs opacity-80">{page.text}</div>
              <div className="text-[12px] opacity-80">{page.feel?.text}</div>
            </div>
            <div className={cn("relative", stacked ? "h-36" : "w-1/2")}>
              {src ? (
                <AppImage
                  fill
                  sizes="450px"
                  src={src}
                  alt=""
                  className={
                    isDark ? "object-cover" : "object-contain object-bottom"
                  }
                />
              ) : null}
            </div>
          </div>
        );
      })}

      {shown.length > 1 ? (
        <div className="space-y-3 rounded-xs bg-muted/60 p-4">
          <div className="text-lg leading-tight">
            {shown.map((m) => m.page.name).join(" or ")}?
          </div>
          <div className="text-xs font-medium">{range.compare?.question}</div>
          <div className="flex flex-wrap gap-1.5">
            {(range.compare?.needs ?? []).map((need: any, i: number) => (
              <span
                key={i}
                className="rounded-xs border border-foreground px-2 py-1 text-[12px]"
              >
                {need.label}
              </span>
            ))}
          </div>
          {labels.map((label) => (
            <div key={label} className="border-t pt-2 text-xs">
              <div className="text-[12px] text-muted-foreground">{label}</div>
              <div className="mt-0.5 grid grid-cols-2 gap-3">
                {shown.map((m) => (
                  <div key={m.slug}>
                    {
                      (m.page.facts ?? []).find((f: any) => f.label === label)
                        ?.value
                    }
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div className="border-t pt-2 text-[12px] text-muted-foreground">
            {range.compare?.same}
          </div>
        </div>
      ) : null}

      {shown.length > 1 && hub.enabled ? (
        <div className="overflow-hidden rounded-xs border">
          <div className="space-y-1 bg-muted/60 p-4">
            <div className="text-[12px] text-muted-foreground">
              Mattress category page
            </div>
            <div className="text-lg leading-tight">
              {shown
                .slice(0, 2)
                .map((m) => m.page.name)
                .join(" and ")}
              , side by side
            </div>
            <div className="text-xs">
              {hub.text} <u>Press both</u> to feel the difference.
            </div>
          </div>
          <div className="space-y-1 p-4" style={dark}>
            <div className="text-lg leading-tight">{hub.roomTitle}</div>
            <div className="text-xs opacity-80">{hub.roomText}</div>
          </div>
          <div className="space-y-4 p-4">
            <div className="text-lg leading-tight">{hub.insideTitle}</div>
            <div className="text-lg leading-tight">
              {hub.extrasTitle.replaceAll("{size}", "King")}
            </div>
            <Pictures
              items={hub.extras.map((e) => ({
                key: e.slug,
                label: e.name || e.slug,
                src: shopPicture(e.image?.src),
              }))}
            />
            <Pictures
              items={hub.links.map((l) => ({
                key: l.collection || l.label,
                label: l.label,
                src: shopPicture(l.image?.src),
              }))}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function Pictures({
  items,
}: {
  items: { key: string; label: string; src: string }[];
}) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {items.map((item, i) => (
        <div key={`${item.key}-${i}`} className="min-w-0">
          <div className="relative aspect-square overflow-hidden rounded-xs bg-muted/60">
            {item.src ? (
              <AppImage
                fill
                sizes="120px"
                src={item.src}
                alt=""
                className="object-contain p-1.5"
              />
            ) : null}
          </div>
          <div className="mt-1 truncate text-[12px]">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
