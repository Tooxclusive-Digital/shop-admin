/* eslint-disable @typescript-eslint/no-explicit-any */
// customiser-sidebar.tsx
"use client";

import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import {
  X,
  Paintbrush,
  Search,
  LayoutTemplate,
  PanelTop,
  PanelBottom,
  FileText,
  Mail,
  Menu,
  Rows3,
  Tag,
  ShoppingBag,
  Megaphone,
  LayoutGrid,
  Store,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { hasOwnCategoryPage, isLsaHome } from "../editor/theme-parts";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
  SheetClose,
} from "@/shared/ui/sheet";

const SECTIONS = [
  {
    id: "appearance",
    label: "Appearance",
    icon: Paintbrush,
    hint: "Branding, colors, radius, fonts",
    accent: "violet",
  },
  {
    id: "header",
    label: "Header",
    icon: PanelTop,
    hint: "Top bar, nav, icons",
    accent: "sky",
  },
  {
    id: "announcements",
    label: "Announcements",
    icon: Megaphone,
    hint: "Popups and top bar offers, with dates",
    accent: "rose",
  },
  {
    id: "homepage",
    label: "Homepage",
    icon: LayoutTemplate,
    hint: "Hero and page settings",
    accent: "amber",
  },
  {
    id: "homeSections",
    label: "Home sections",
    icon: Rows3,
    // Deliberately "Home sections" rather than "Sections": About and
    // Contact have their own sections arrays, so a bare label would read
    // as though it governed those too.
    hint: "Content blocks on the homepage",
    accent: "amber",
  },
  {
    id: "shopPage",
    label: "Shop page",
    icon: Store,
    hint: "Departments and their photos",
    accent: "sky",
  },
  {
    id: "categoryPage",
    label: "Category page",
    icon: LayoutGrid,
    hint: "Product photos",
    accent: "sky",
  },
  {
    id: "productPage",
    label: "Product page",
    icon: ShoppingBag,
    hint: "Photos, details, suggested products",
    accent: "sky",
  },
  {
    id: "footer",
    label: "Footer",
    icon: PanelBottom,
    hint: "Links, newsletter, payments, WhatsApp",
    accent: "emerald",
  },
  {
    id: "seo",
    label: "SEO",
    icon: Search,
    hint: "Title, OG, canonical",
    accent: "rose",
  },
  {
    id: "about",
    label: "About",
    icon: FileText,
    hint: "About page sections",
    accent: "indigo",
  },
  {
    id: "contact",
    label: "Contact",
    icon: Mail,
    hint: "Contact sections",
    accent: "teal",
  },
  {
    id: "services",
    label: "Services",
    icon: Tag,
    hint: "Services & Pricing page hero",
    accent: "amber",
  },
] as const;

const ACCENT_CLASSES: Record<
  string,
  { icon: string; bg: string; bar: string }
> = {
  violet: {
    icon: "text-violet-600 dark:text-violet-400",
    bg: "bg-violet-50 dark:bg-violet-500/15",
    bar: "bg-violet-500",
  },
  sky: { icon: "text-sky-600 dark:text-sky-400", bg: "bg-sky-50 dark:bg-sky-500/15", bar: "bg-sky-500" },
  amber: { icon: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-500/15", bar: "bg-amber-500" },
  emerald: {
    icon: "text-emerald-600 dark:text-emerald-400",
    bg: "bg-emerald-50 dark:bg-emerald-500/15",
    bar: "bg-emerald-500",
  },
  rose: { icon: "text-rose-600 dark:text-rose-400", bg: "bg-rose-50 dark:bg-rose-500/15", bar: "bg-rose-500" },
  indigo: {
    icon: "text-indigo-600 dark:text-indigo-400",
    bg: "bg-indigo-50 dark:bg-indigo-500/15",
    bar: "bg-indigo-500",
  },
  teal: { icon: "text-teal-600 dark:text-teal-400", bg: "bg-teal-50 dark:bg-teal-500/15", bar: "bg-teal-500" },
};

export type StorefrontSectionId = (typeof SECTIONS)[number]["id"];

function getVisibleSections(args: {
  resolved: ResolvedStorefrontConfig;
  headerMenu?: { about: boolean; contact: boolean; blog: boolean };
  bookingsEnabled?: boolean;
}) {
  const { resolved, headerMenu, bookingsEnabled } = args;
  return SECTIONS.filter((s) => {
    if (s.id === "about") {
      return (
        !!headerMenu?.about && Array.isArray(resolved.pages?.about?.sections)
      );
    }
    if (s.id === "contact") {
      return (
        !!headerMenu?.contact &&
        Array.isArray(resolved.pages?.contact?.sections)
      );
    }
    if (s.id === "services") {
      return !!bookingsEnabled;
    }
    if (s.id === "shopPage") {
      return isLsaHome(resolved.meta?.themeKey);
    }
    if (s.id === "categoryPage") {
      return hasOwnCategoryPage(resolved.meta?.themeKey);
    }
    return true;
  });
}

function SidebarNav({
  active,
  onSelect,
  visibleSections,
  closeOnSelect,
}: {
  active: StorefrontSectionId;
  onSelect: (id: StorefrontSectionId) => void;
  visibleSections: typeof SECTIONS;
  closeOnSelect?: boolean;
}) {
  return (
    <nav className="flex-1 space-y-1 p-3">
      {visibleSections.map((s) => {
        const Icon = s.icon;
        const isActive = active === s.id;
        const accent = ACCENT_CLASSES[(s as any).accent] ?? ACCENT_CLASSES.sky;

        const btn = (
          <button
            key={s.id}
            onClick={() => onSelect(s.id)}
            className={cn(
              "group relative w-full rounded-lg px-3 py-2 text-left transition-all duration-200 flex gap-3 items-start",
              isActive
                ? cn(accent.bg, "shadow-sm")
                : "hover:bg-muted/60 hover:translate-x-0.5",
            )}
          >
            <span
              className={cn(
                "absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full transition-all duration-200",
                isActive ? accent.bar : "bg-transparent",
              )}
            />

            <span
              className={cn(
                "mt-0.5 transition-colors duration-200",
                isActive
                  ? accent.icon
                  : "text-muted-foreground group-hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
            </span>

            <span className="flex-1 min-w-0">
              <span
                className={cn(
                  "block text-sm truncate transition-colors duration-200",
                  isActive ? cn("font-semibold", accent.icon) : "font-medium",
                )}
              >
                {s.label}
              </span>
              <span className="block text-xs text-muted-foreground truncate">
                {s.hint}
              </span>
            </span>
          </button>
        );

        return closeOnSelect ? (
          <SheetClose asChild key={s.id}>
            {btn}
          </SheetClose>
        ) : (
          btn
        );
      })}
    </nav>
  );
}

/** Desktop sidebar (unchanged) */
export function CustomiserSidebar({
  active,
  onSelect,
  resolved,
  headerMenu,
  bookingsEnabled,
}: {
  active: StorefrontSectionId;
  onSelect: (id: StorefrontSectionId) => void;
  resolved: ResolvedStorefrontConfig;
  headerMenu?: { about: boolean; contact: boolean; blog: boolean };
  bookingsEnabled?: boolean;
}) {
  const visibleSections = getVisibleSections({ resolved, headerMenu, bookingsEnabled });

  return (
    <aside className="hidden md:flex w-80 shrink-0 border-r bg-card flex-col">
      <SidebarNav
        active={active}
        onSelect={onSelect}
        visibleSections={visibleSections as any}
      />

      <div className="border-t p-3">
        <div className="text-xs text-muted-foreground flex items-center justify-between">
          <span>Preview</span>
          <span className="rounded-full bg-muted px-2 py-1 text-[12px]">
            Resolved config
          </span>
        </div>
      </div>
    </aside>
  );
}

/** Mobile sheet trigger + sheet nav */
export function CustomiserSidebarMobile({
  active,
  onSelect,
  resolved,
  headerMenu,
  bookingsEnabled,
}: {
  active: StorefrontSectionId;
  onSelect: (id: StorefrontSectionId) => void;
  resolved: ResolvedStorefrontConfig;
  headerMenu?: { about: boolean; contact: boolean; blog: boolean };
  bookingsEnabled?: boolean;
}) {
  const router = useRouter();
  const visibleSections = getVisibleSections({ resolved, headerMenu, bookingsEnabled });

  const activeLabel =
    (SECTIONS.find((s) => s.id === active)?.label as string) ?? "Sections";

  return (
    <div className="md:hidden">
      <Sheet>
        <div className="flex items-center justify-between gap-2 border-b bg-card px-3 py-2">
          <SheetTrigger asChild>
            <Button variant="clean" className="h-9 gap-2">
              <Menu className="h-4 w-4" />
              <span className="text-sm font-medium">{activeLabel}</span>
            </Button>
          </SheetTrigger>

          <Button
            variant="ghost"
            className="h-9 w-9 p-0"
            onClick={() => router.push("/online-store")}
            aria-label="Close customiser"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <SheetContent side="left" className="w-[320px] p-0">
          <SheetHeader className="px-4 py-3 border-b">
            <SheetTitle>Website</SheetTitle>
            <SheetDescription>Edit and preview your website</SheetDescription>
          </SheetHeader>

          <SidebarNav
            active={active}
            onSelect={onSelect}
            visibleSections={visibleSections as any}
            closeOnSelect
          />

          <div className="border-t p-3">
            <div className="text-xs text-muted-foreground flex items-center justify-between">
              <span>Preview</span>
              <span className="rounded-full bg-muted px-2 py-1 text-[12px]">
                Resolved config
              </span>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
