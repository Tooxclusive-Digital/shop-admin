/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useSession } from "next-auth/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { fieldHighlightClass } from "../helpers/helpers";
import { productLabel, type SavedProduct } from "../editor/product-field";
import type { HeroCtaStyle } from "../types/storefront-config.types";

/** Adire's own shapes in the customiser's preview: photos side by side
 *  over one set of words, large category names, a look, text columns. */

const primary = {
  backgroundColor: "hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary-foreground))",
};

const outline = {
  border: "1px solid hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary))",
};

export type AdirePhoto = {
  src?: string;
  product?: SavedProduct;
  link?: string;
};

export function AdireHeroPreview({
  photos,
  active,
  heading,
  subtext,
  ctaLabel,
  ctaStyle,
  centred,
  headingClass,
  subtextClass,
  phone,
  focusedField,
}: {
  photos: AdirePhoto[];
  /** The photo open in the editor. */
  active?: number;
  heading?: string;
  subtext?: string;
  ctaLabel?: string;
  ctaStyle: HeroCtaStyle;
  centred: boolean;
  headingClass: string;
  subtextClass: string;
  phone: boolean;
  focusedField?: string | null;
}) {
  const shown = photos.filter((p) => p.src);
  const across = Math.min(shown.length, 3);
  const width =
    across < 2
      ? "100%"
      : phone
        ? "82%"
        : `calc((100% - ${(across - 1) * 3}px) / ${across})`;

  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto [scrollbar-width:none]">
        {shown.length ? (
          shown.map((p, i) => (
            <div
              key={`${p.src}-${i}`}
              style={{ width }}
              className={cn(
                "relative h-64 shrink-0 bg-muted",
                shown.length > 1 &&
                  photos.indexOf(p) === active &&
                  "ring-2 ring-primary ring-inset",
              )}
            >
              <AppImage
                fill
                sizes="450px"
                src={p.src!}
                alt=""
                className="object-cover object-[50%_25%]"
              />
              {p.product?.productSlug || p.link ? (
                <span className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate bg-white px-2 py-1 text-[11px] font-medium text-foreground">
                  {p.product?.productSlug ? productLabel(p.product) : p.link}
                </span>
              ) : null}
            </div>
          ))
        ) : (
          <div className="grid h-64 w-full place-items-center bg-muted text-xs text-muted-foreground">
            Choose a photo
          </div>
        )}
      </div>

      <div
        className={cn(
          "flex gap-3 px-4 pt-5",
          centred
            ? "flex-col items-center text-center"
            : phone
              ? "flex-col"
              : "items-end justify-between",
        )}
      >
        <div
          className={cn(
            "max-w-md leading-tight",
            headingClass,
            fieldHighlightClass(focusedField, "hero.heading"),
          )}
        >
          {heading || "Headline"}
        </div>
        <div
          className={cn(
            "flex gap-4",
            centred
              ? "flex-col items-center"
              : phone
                ? "flex-col"
                : "items-end",
          )}
        >
          {subtext ? (
            <div
              className={cn(
                "max-w-[260px]",
                subtextClass,
                fieldHighlightClass(focusedField, "hero.subtext"),
              )}
            >
              {subtext}
            </div>
          ) : null}
          {ctaLabel ? (
            <span
              className={cn(
                "inline-flex shrink-0 items-center justify-center rounded-xs px-4 py-2 text-xs font-medium",
                fieldHighlightClass(focusedField, "hero.cta"),
                fieldHighlightClass(focusedField, "theme.primaryColor"),
              )}
              style={ctaStyle === "outline" ? outline : primary}
            >
              {ctaLabel}
              {ctaStyle === "arrow" ? (
                <ArrowRight className="ml-1.5 size-3.5" />
              ) : null}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The shop's own categories as large names. */
export function CategoryNamesPreview({
  title,
  subtitle,
  phone,
}: {
  title?: string;
  subtitle?: string;
  phone: boolean;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { categories } = useCategories(session, axios, activeStoreId);

  return (
    <div>
      <div className="text-xs text-muted-foreground">
        {title || "Shop by category"}
      </div>
      {subtitle ? <div className="text-xs">{subtitle}</div> : null}
      {categories.length ? (
        <div
          className={cn(
            "mt-1 flex gap-x-4 gap-y-0.5",
            phone
              ? "overflow-hidden text-base whitespace-nowrap"
              : "flex-wrap text-2xl",
          )}
        >
          {categories.slice(0, 8).map((c) => (
            <span key={c.id}>{c.name}</span>
          ))}
        </div>
      ) : (
        <div className="mt-1 text-[12px] text-muted-foreground">
          Your categories show here once you add some.
        </div>
      )}
    </div>
  );
}

export function LookPreview({
  section,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  const items: (SavedProduct & { note?: string; x?: number; y?: number })[] =
    Array.isArray(section?.items) ? section.items : [];
  const src = section?.image?.src;
  const button = section?.bundleSlug
    ? "Buy them together"
    : items.length > 1
      ? "Add them all"
      : "Add to bag";

  return (
    <div
      className={cn(
        "-mx-4 grid bg-muted/50",
        stacked ? "grid-cols-1" : "grid-cols-2",
      )}
    >
      <div className="relative min-h-60 overflow-hidden bg-muted">
        {src ? (
          <AppImage
            fill
            sizes="450px"
            src={src}
            alt=""
            className="object-cover object-[50%_25%]"
          />
        ) : null}
      </div>
      <div className="self-center p-4">
        {section?.title ? <div className="text-lg">{section.title}</div> : null}
        {section?.subtitle ? (
          <div className="text-xs text-muted-foreground">
            {section.subtitle}
          </div>
        ) : null}
        <div className="mt-2">
          {items.map((it, i) => (
            <div
              key={`${it.productSlug}-${i}`}
              className="flex items-center gap-2.5 border-b py-2"
            >
              <div className="relative h-10 w-8 shrink-0 overflow-hidden bg-muted">
                {it.productImage ? (
                  <AppImage
                    fill
                    sizes="32px"
                    src={it.productImage}
                    alt=""
                    className="object-cover"
                  />
                ) : null}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-medium">
                  {productLabel(it)}
                </div>
                {it.note ? (
                  <div className="truncate text-[12px] text-muted-foreground">
                    {it.note}
                  </div>
                ) : null}
              </div>
            </div>
          ))}
        </div>
        <span
          className="mt-3 inline-block rounded-xs px-4 py-2 text-xs font-medium"
          style={primary}
        >
          {button}
        </span>
      </div>
    </div>
  );
}

export function TextColumnsPreview({
  section,
  stacked,
}: {
  section: any;
  stacked: boolean;
}) {
  const items: any[] = (section?.items ?? []).filter(
    (c: any) => c?.title || c?.text,
  );
  return (
    <div>
      {section?.title ? (
        <div className="mb-3 text-lg">{section.title}</div>
      ) : null}
      <div
        className="grid gap-x-6 gap-y-3"
        style={{
          gridTemplateColumns: `repeat(${stacked ? 1 : Math.max(items.length, 1)}, minmax(0, 1fr))`,
        }}
      >
        {items.map((c, i) => (
          <div key={i} className="border-t border-foreground pt-2">
            <div className="text-xs font-medium">{c.title}</div>
            <div className="mt-0.5 text-[12px]">{c.text}</div>
            {c.cta?.label ? (
              <div className="mt-1 text-[12px] underline">{c.cta.label}</div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
