"use client";

import { cn } from "@/lib/utils";
import { hasOwnCategoryPage, isLsaHome } from "../editor/theme-parts";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

const SECTIONS = [
  { id: "appearance", label: "Logo and colour", group: "" },
  { id: "homepage", label: "Home", group: "Pages" },
  { id: "shopPage", label: "Shop page", group: "Pages" },
  { id: "categoryPage", label: "Category page", group: "Pages" },
  { id: "productPage", label: "Product page", group: "Pages" },
  { id: "services", label: "Services", group: "Pages" },
  { id: "about", label: "About us", group: "Pages" },
  { id: "contact", label: "Contact", group: "Pages" },
  { id: "header", label: "Top of the page", group: "On every page" },
  { id: "footer", label: "Bottom of the page", group: "On every page" },
  { id: "announcements", label: "Offers and popups", group: "More" },
  { id: "seo", label: "How you look on Google", group: "More" },
] as const;

export type StorefrontSectionId = (typeof SECTIONS)[number]["id"];

const GROUPS = ["", "Pages", "On every page", "More"];

export const sectionLabel = (id: StorefrontSectionId) =>
  SECTIONS.find((s) => s.id === id)?.label ?? "";

/** Whether this shop has the page: About and Contact are switched on in
 *  the menu, Services needs bookings, and some pages belong to a design. */
export function hasSection(
  id: StorefrontSectionId,
  {
    resolved,
    headerMenu,
    bookingsEnabled,
  }: {
    resolved: ResolvedStorefrontConfig;
    headerMenu?: { about: boolean; contact: boolean };
    bookingsEnabled?: boolean;
  },
): boolean {
  switch (id) {
    case "about":
      return (
        !!headerMenu?.about && Array.isArray(resolved.pages?.about?.sections)
      );
    case "contact":
      return (
        !!headerMenu?.contact &&
        Array.isArray(resolved.pages?.contact?.sections)
      );
    case "services":
      return !!bookingsEnabled;
    case "shopPage":
      return isLsaHome(resolved.meta?.themeKey);
    case "categoryPage":
      return hasOwnCategoryPage(resolved.meta?.themeKey);
    default:
      return true;
  }
}

/** The website's pages and what is on all of them. */
export function CustomiserNav({
  active,
  has,
  onSelect,
}: {
  active: StorefrontSectionId;
  has: (id: StorefrontSectionId) => boolean;
  onSelect: (id: StorefrontSectionId) => void;
}) {
  return (
    <nav aria-label="Parts of your website" className="space-y-4 p-3">
      {GROUPS.map((group) => (
        <div key={group} className="space-y-0.5">
          {group ? (
            <div className="px-3 pb-1 text-xs text-muted-foreground">
              {group}
            </div>
          ) : null}
          {SECTIONS.filter((s) => s.group === group && has(s.id)).map((s) => (
            <button
              key={s.id}
              type="button"
              aria-current={active === s.id ? "page" : undefined}
              onClick={() => onSelect(s.id)}
              className={cn(
                "w-full rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                active === s.id
                  ? "bg-primary/10 font-semibold text-primary"
                  : "font-medium hover:bg-muted",
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
