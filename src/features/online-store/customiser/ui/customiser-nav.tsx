"use client";

import {
  FileText,
  LayoutGrid,
  LayoutTemplate,
  Mail,
  Megaphone,
  Paintbrush,
  PanelBottom,
  PanelTop,
  Search,
  ShoppingBag,
  Store,
  Tag,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { hasOwnCategoryPage, isLsaHome } from "../editor/theme-parts";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

const SECTIONS = [
  {
    id: "appearance",
    label: "Logo and colour",
    group: "",
    icon: Paintbrush,
    accent: "violet",
  },
  {
    id: "homepage",
    label: "Home",
    group: "Pages",
    icon: LayoutTemplate,
    accent: "amber",
  },
  {
    id: "shopPage",
    label: "Shop page",
    group: "Pages",
    icon: Store,
    accent: "sky",
  },
  {
    id: "categoryPage",
    label: "Category page",
    group: "Pages",
    icon: LayoutGrid,
    accent: "sky",
  },
  {
    id: "productPage",
    label: "Product page",
    group: "Pages",
    icon: ShoppingBag,
    accent: "sky",
  },
  {
    id: "services",
    label: "Services",
    group: "Pages",
    icon: Tag,
    accent: "amber",
  },
  {
    id: "about",
    label: "About us",
    group: "Pages",
    icon: FileText,
    accent: "indigo",
  },
  {
    id: "contact",
    label: "Contact",
    group: "Pages",
    icon: Mail,
    accent: "teal",
  },
  {
    id: "header",
    label: "Top of the page",
    group: "On every page",
    icon: PanelTop,
    accent: "sky",
  },
  {
    id: "footer",
    label: "Bottom of the page",
    group: "On every page",
    icon: PanelBottom,
    accent: "emerald",
  },
  {
    id: "announcements",
    label: "Offers and popups",
    group: "More",
    icon: Megaphone,
    accent: "rose",
  },
  {
    id: "seo",
    label: "How you look on Google",
    group: "More",
    icon: Search,
    accent: "rose",
  },
] as const;

/** Each part's own colour, shown while it is open. */
const ACCENTS: Record<
  (typeof SECTIONS)[number]["accent"],
  { text: string; bg: string; bar: string }
> = {
  violet: {
    text: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-500/15",
    bar: "bg-violet-500",
  },
  sky: {
    text: "text-sky-600 dark:text-sky-400",
    bg: "bg-sky-50 dark:bg-sky-500/15",
    bar: "bg-sky-500",
  },
  amber: {
    text: "text-amber-600 dark:text-amber-400",
    bg: "bg-amber-50 dark:bg-amber-500/15",
    bar: "bg-amber-500",
  },
  emerald: {
    text: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-500/15",
    bar: "bg-emerald-500",
  },
  rose: {
    text: "text-rose-600 dark:text-rose-400",
    bg: "bg-rose-50 dark:bg-rose-500/15",
    bar: "bg-rose-500",
  },
  indigo: {
    text: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50 dark:bg-indigo-500/15",
    bar: "bg-indigo-500",
  },
  teal: {
    text: "text-teal-600 dark:text-teal-400",
    bg: "bg-teal-50 dark:bg-teal-500/15",
    bar: "bg-teal-500",
  },
};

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
          {SECTIONS.filter((s) => s.group === group && has(s.id)).map((s) => {
            const Icon = s.icon;
            const isActive = active === s.id;
            const accent = ACCENTS[s.accent];
            return (
              <button
                key={s.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelect(s.id)}
                className={cn(
                  "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-colors",
                  isActive
                    ? cn("font-semibold shadow-sm", accent.bg, accent.text)
                    : "font-medium hover:bg-muted",
                )}
              >
                {isActive ? (
                  <span
                    className={cn(
                      "absolute inset-y-1.5 left-0 w-0.5 rounded-full",
                      accent.bar,
                    )}
                  />
                ) : null}
                <Icon
                  aria-hidden
                  className={cn(
                    "size-4 shrink-0",
                    !isActive &&
                      "text-muted-foreground transition-colors group-hover:text-foreground",
                  )}
                />
                {s.label}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
