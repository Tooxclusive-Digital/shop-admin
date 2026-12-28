/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { LayoutGroup, motion } from "framer-motion";
import { ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { useBookingsEnabled } from "@/features/subscription/hooks/use-plan-feature";
import { BOOKING_SECTION_TYPES } from "./booking-sections-board";
import { themeDraws } from "./theme-parts";

/**
 * The homepage's sections in the order they show, to move up and down.
 * Moving an image & text block "up" from inside its own card changed its
 * place among sections edited elsewhere, so nothing in the editor moved
 * and it looked like the arrow did nothing. Here every visible section is
 * in one list and the row slides to its new place.
 */

const NAMES: Record<string, string> = {
  topCategories: "Shop by category",
  productCategoryGrid: "Category grid",
  categoryShowcase: "Category",
  productTabs: "Product tabs",
  latestProducts: "New arrivals",
  onSaleProducts: "Deals",
  bestSellersProducts: "Best sellers",
  featureShowcase: "Image & text",
  testimonials: "Testimonials",
  featuredServices: "Services & pricing",
  happyCustomers: "Happy customers",
  brandCarousel: "Brands",
  featuredProduct: "Featured product",
  pricingCards: "Pricing",
  intro: "Intro",
  servicesMenu: "Services menu",
  getTheLook: "Get the look",
  team: "Team",
  workGallery: "Our work",
  visit: "Find us",
  policies: "Before you come",
  shopTheLook: "Shop the look",
  textColumns: "Text columns",
  shopByPrice: "Shop by price",
  bedSizeSection: "Bed size",
  bedLayersSection: "Bed layers",
  beddingSetsSection: "Bedding sets",
  mattressPairSection: "Mattresses",
  towelWallSection: "Towels",
  roomTilesSection: "Rest of the room",
  homeStoresSection: "Stores",
};

const humanise = (type: string) =>
  type
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (c) => c.toUpperCase());

function label(section: any) {
  const name = NAMES[section?.type] ?? humanise(String(section?.type ?? ""));
  const title: string =
    section?.title || section?.content?.title || section?.label || "";
  return { name, title: title && title !== name ? title : "" };
}

/** Shown on the storefront: hidden sections (the rails/tabs alternative,
 *  a switched-off block) aren't in the list and aren't stepped over. */
const isVisible = (s: any) => !!s?.type && s.enabled !== false;

export function SectionOrderList({
  sections,
  autosaveSections,
  themeKey,
}: {
  sections: any[];
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
  themeKey?: string | null;
}) {
  const [flashKey, setFlashKey] = React.useState<string | null>(null);
  // Booking sections are only listed for a store that takes bookings.
  const { bookingsEnabled } = useBookingsEnabled();

  // Stable keys so a moved row animates rather than swapping its text:
  // a section's own id when it has one, else its type and which one of
  // that type it is (unique among visible sections of a type in order).
  const rows = React.useMemo(() => {
    const seen = new Map<string, number>();
    return sections
      .map((s, index) => ({ s, index }))
      .filter(
        ({ s }) =>
          isVisible(s) &&
          themeDraws(s.type, themeKey) &&
          (bookingsEnabled || !BOOKING_SECTION_TYPES.has(s.type)),
      )
      .map(({ s, index }) => {
        const n = seen.get(s.type) ?? 0;
        seen.set(s.type, n + 1);
        const key = s.id ? `${s.type}:${s.id}` : `${s.type}#${n}`;
        return { key, index, ...label(s) };
      });
  }, [sections, bookingsEnabled, themeKey]);

  function move(rowIndex: number, dir: -1 | 1) {
    const target = rows[rowIndex + dir];
    const row = rows[rowIndex];
    if (!target || !row) return;
    // Lands next to the visible neighbour, hidden sections in between
    // staying where they are relative to everything else.
    const next = [...sections];
    const [item] = next.splice(row.index, 1);
    next.splice(target.index, 0, item);
    autosaveSections(next, { debounceMs: 0 });
    setFlashKey(row.key);
    window.setTimeout(
      () => setFlashKey((k) => (k === row.key ? null : k)),
      700,
    );
  }

  if (rows.length < 2) return null;

  return (
    <div className="space-y-2">
      <div>
        <div className="text-sm font-semibold">Homepage order</div>
        <div className="mt-1 text-xs text-muted-foreground">
          The order sections appear on your homepage, under the hero
        </div>
      </div>

      <LayoutGroup>
        <ol className="space-y-1.5">
          {rows.map((row, i) => (
            <motion.li
              key={row.key}
              layout
              transition={{ type: "spring", stiffness: 500, damping: 38 }}
              className={cn(
                "flex items-center gap-3 rounded-md border bg-card px-3 py-2 transition-[box-shadow,border-color] duration-300",
                flashKey === row.key
                  ? "border-primary/50 shadow-md ring-2 ring-primary/30"
                  : "shadow-xs",
              )}
            >
              <span className="w-5 shrink-0 text-xs tabular-nums text-muted-foreground">
                {i + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {row.name}
                {row.title ? (
                  <span className="text-muted-foreground"> · {row.title}</span>
                ) : null}
              </span>
              <button
                type="button"
                aria-label={`Move ${row.name} up`}
                disabled={i === 0}
                onClick={() => move(i, -1)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronUp className="size-4" />
              </button>
              <button
                type="button"
                aria-label={`Move ${row.name} down`}
                disabled={i === rows.length - 1}
                onClick={() => move(i, 1)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground active:scale-90 disabled:pointer-events-none disabled:opacity-30"
              >
                <ChevronDown className="size-4" />
              </button>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>
    </div>
  );
}
