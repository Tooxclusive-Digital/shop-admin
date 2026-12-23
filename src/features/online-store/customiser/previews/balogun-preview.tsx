/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useSession } from "next-auth/react";
import { MapPin, Plus, Search, ShoppingBag, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppImage } from "@/shared/ui/app-image";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useCategories } from "@/features/products/categories/hooks/use-categories";
import { fieldHighlightClass } from "../helpers/helpers";
import { isOwnPicture } from "../helpers/pictures";
import { productLabel, type SavedProduct } from "../editor/product-field";
import type { HeroCtaStyle } from "../types/storefront-config.types";

/** Balogun's own shapes in the customiser's preview: the header in the
 *  shop's colour, the band under it, and products by price. */

const primary = {
  backgroundColor: "hsl(var(--preview-primary))",
  color: "hsl(var(--preview-primary-foreground))",
};

const accent = {
  backgroundColor: "hsl(var(--preview-accent))",
  color: "hsl(var(--preview-accent-foreground))",
};

export function BalogunHeaderPreview({
  logoUrl,
  storeName,
  plate,
  place,
  items,
  phone,
  editing,
  focusedField,
}: {
  logoUrl?: string;
  storeName: string;
  /** A light background behind the logo. */
  plate: boolean;
  place?: string;
  items: { label: string; href: string }[];
  phone: boolean;
  editing: boolean;
  focusedField?: string | null;
}) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const { activeStoreId } = useStoreScope();
  const { categories } = useCategories(session, axios, activeStoreId);

  // The storefront starts a menu that names no category with the shop's own.
  const own = items.some((i) => i.href?.startsWith("/collections/"));
  const menu = [
    ...(own ? [] : categories.slice(0, 7).map((c) => c.name)),
    ...items.filter((i) => i.href !== "/").map((i) => i.label),
  ];

  return (
    <div
      className={cn(editing && "ring-2 ring-muted-foreground/30 ring-inset")}
    >
      <div
        className={cn(
          "flex flex-wrap items-center gap-3 px-4 py-3 text-xs",
          fieldHighlightClass(focusedField, "theme.primaryColor"),
        )}
        style={primary}
      >
        {isOwnPicture(logoUrl) ? (
          <span
            className={cn(
              "flex h-8 items-center",
              plate && "rounded-md bg-white px-2 py-1",
            )}
          >
            <AppImage
              width={120}
              height={24}
              src={logoUrl!}
              alt={`${storeName} logo`}
              className="h-5 w-auto"
            />
          </span>
        ) : (
          <span className="text-lg font-extrabold tracking-tight">
            {storeName}
          </span>
        )}
        <span
          className={cn(
            "flex h-8 items-center overflow-hidden rounded-lg bg-white text-muted-foreground",
            phone ? "order-last w-full" : "min-w-0 flex-1",
          )}
        >
          <span className="flex-1 truncate px-3">
            Search products and categories
          </span>
          <span
            className="grid h-full w-9 shrink-0 place-items-center"
            style={accent}
          >
            <Search className="size-3.5" />
          </span>
        </span>
        {place && !phone ? (
          <span
            className={cn(
              "flex items-center gap-1",
              fieldHighlightClass(focusedField, "header.place"),
            )}
          >
            <MapPin className="size-3.5" />
            {place}
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-3">
          <User className="size-4" />
          <ShoppingBag className="size-4" />
        </span>
      </div>
      {place && phone ? (
        <div
          className={cn(
            "flex items-center gap-1 px-4 pb-2 text-xs",
            fieldHighlightClass(focusedField, "header.place"),
          )}
          style={primary}
        >
          <MapPin className="size-3.5" />
          {place}
        </div>
      ) : null}
      {phone || !menu.length ? null : (
        <div className="flex gap-4 overflow-hidden border-b px-4 py-2.5 text-xs font-medium whitespace-nowrap">
          {menu.map((label, i) => (
            <span key={`${label}-${i}`}>{label}</span>
          ))}
        </div>
      )}
    </div>
  );
}

function ProductShape({ product }: { product?: SavedProduct }) {
  return (
    <div className="w-[104px] shrink-0 rounded-lg bg-white p-1.5 text-foreground">
      <div className="relative aspect-5/6 overflow-hidden rounded-md bg-muted">
        {product?.productImage ? (
          <AppImage
            fill
            sizes="104px"
            src={product.productImage}
            alt=""
            className="object-cover"
          />
        ) : null}
        <span className="absolute right-1 bottom-1 grid size-5 place-items-center rounded-full bg-white shadow">
          <Plus className="size-3" />
        </span>
      </div>
      <div className="mt-1 h-2 w-1/2 rounded bg-muted" />
      <div className="mt-1 truncate text-[11px]">
        {product ? productLabel(product) : "New product"}
      </div>
    </div>
  );
}

export function BalogunBandPreview({
  heading,
  subtext,
  ctaLabel,
  ctaStyle,
  centred,
  headingClass,
  subtextClass,
  products,
  photos,
  phone,
  focusedField,
}: {
  heading?: string;
  subtext?: string;
  ctaLabel?: string;
  ctaStyle: HeroCtaStyle;
  centred: boolean;
  headingClass: string;
  subtextClass: string;
  /** Left out when the band shows photos. */
  products?: SavedProduct[];
  photos: string[];
  phone: boolean;
  focusedField?: string | null;
}) {
  const stands = products?.length ? products : Array(4).fill(undefined);
  return (
    <div className="p-4">
      <div
        className={cn(
          "grid overflow-hidden rounded-2xl",
          !phone && "grid-cols-[1fr_1.3fr]",
          fieldHighlightClass(focusedField, "theme.accentColor"),
        )}
        style={accent}
      >
        <div
          className={cn(
            "flex flex-col gap-3 p-5",
            !phone && "justify-between",
            centred && "items-center text-center",
          )}
        >
          <div>
            <div
              className={cn(
                "leading-none font-extrabold tracking-tight",
                headingClass,
                fieldHighlightClass(focusedField, "hero.heading"),
              )}
            >
              {heading || "Headline"}
            </div>
            {subtext && !(phone && products) ? (
              <div
                className={cn(
                  "mt-2",
                  subtextClass,
                  fieldHighlightClass(focusedField, "hero.subtext"),
                )}
              >
                {subtext}
              </div>
            ) : null}
          </div>
          {ctaLabel ? (
            <span
              className={cn(
                "self-start text-xs font-semibold",
                centred && "self-center",
                phone && products
                  ? "underline underline-offset-2"
                  : "rounded-lg px-4 py-2",
                fieldHighlightClass(focusedField, "hero.cta"),
              )}
              style={
                phone && products
                  ? undefined
                  : ctaStyle === "outline"
                    ? { border: "1px solid currentColor" }
                    : primary
              }
            >
              {ctaLabel}
            </span>
          ) : null}
        </div>
        {products ? (
          <div className="flex gap-2 overflow-hidden p-3">
            {stands.map((p, i) => (
              <ProductShape key={p?.productSlug ?? i} product={p} />
            ))}
          </div>
        ) : (
          <div className="flex h-56 gap-1 overflow-hidden">
            {photos.length ? (
              photos.slice(0, 3).map((src, i) => (
                <div key={`${src}-${i}`} className="relative flex-1 bg-muted">
                  <AppImage
                    fill
                    sizes="400px"
                    src={src}
                    alt=""
                    className="object-cover object-[50%_30%]"
                  />
                </div>
              ))
            ) : (
              <div className="grid flex-1 place-items-center bg-muted text-xs text-muted-foreground">
                Choose a photo
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** "Under 15,000", "15,000 to 30,000", "Over 30,000", as the shop words it. */
function groupNames(steps: unknown): string[] {
  const edges = [
    ...new Set(
      (Array.isArray(steps) ? steps : []).map(Number).filter((n) => n > 0),
    ),
  ].sort((a, b) => a - b);
  const say = (n: number) => n.toLocaleString("en");
  if (!edges.length) return ["Lowest prices", "In between", "Highest prices"];
  return [
    `Under ${say(edges[0])}`,
    ...edges.slice(1).map((n, i) => `${say(edges[i])} to ${say(n)}`),
    `Over ${say(edges[edges.length - 1])}`,
  ];
}

export function ShopByPricePreview({
  section,
  productCols,
}: {
  section: any;
  productCols: string;
}) {
  return (
    <>
      <div className="text-sm font-semibold">
        {section.title || "Shop by price"}
      </div>
      <div className="flex flex-wrap gap-2 text-xs font-medium">
        {groupNames(section.steps).map((name, i) => (
          <span
            key={name}
            className={cn("rounded-full px-3 py-1.5", i > 0 && "border")}
            style={i === 0 ? primary : undefined}
          >
            {name}
          </span>
        ))}
      </div>
      <div className={cn("grid gap-3", productCols)} aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <div key={i}>
            <div className="aspect-5/6 rounded-lg bg-muted" />
            <div className="mt-1.5 h-2 w-1/2 rounded bg-muted" />
          </div>
        ))}
      </div>
    </>
  );
}
