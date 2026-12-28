/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { cn } from "@/lib/utils";
import { Search, User, ShoppingCart, Heart, Mail } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { buildMenu } from "../helpers/header-editor";
import { isNavItemVisible } from "../helpers/nav-items";
import { fieldHighlightClass } from "../helpers/helpers";
import type { PreviewBreakpoint } from "../types/customiser.type";
import { isAsiko, isBalogun, isSuku } from "../editor/theme-parts";
import { BalogunHeaderPreview } from "./balogun-preview";

const BREAKPOINT_WIDTH: Record<PreviewBreakpoint, string> = {
  desktop: "100%",
  tablet: "768px",
  mobile: "390px",
};

export function PreviewShell({
  section,
  draft,
  storeName,
  logoUrl,
  topBar,
  headerItems,
  footer,
  seoCard,
  previewThemeVars,
  wishlistEnabled,
  navEnabled,
  breakpoint = "desktop",
  themeKey,
  children,
}: {
  section: string;
  draft: any;
  storeName: string;
  logoUrl: string;
  topBar: any;
  headerItems: any[];
  footer: any;
  seoCard?: React.ReactNode;
  previewThemeVars?: React.CSSProperties;
  wishlistEnabled: boolean;
  navEnabled: boolean;
  breakpoint?: PreviewBreakpoint;
  themeKey?: string | null;
  children: React.ReactNode;
}) {
  const previewLogo = section === "appearance" ? draft.logoUrl : logoUrl;

  // Suku's header and footer are in the shop's colour. Asiko's header is in
  // its soft colour, its footer dark. Neither has a bar or newsletter box.
  const suku = isSuku(themeKey);
  const booking = suku || isAsiko(themeKey);
  const bandStyle: React.CSSProperties | undefined = suku
    ? {
        backgroundColor: "hsl(var(--preview-primary))",
        color: "hsl(var(--preview-primary-foreground))",
      }
    : undefined;
  const headerStyle: React.CSSProperties | undefined =
    booking && !suku
      ? {
          backgroundColor: "hsl(var(--preview-accent))",
          color: "hsl(var(--preview-accent-foreground))",
        }
      : bandStyle;

  const previewTopBarEnabled =
    !booking && (draft.announcementEnabled ?? !!topBar?.enabled);

  const previewTopBarText =
    draft.announcementText ?? topBar?.slides?.[0]?.text ?? "Announcement";

  const previewWishlist = draft.wishlistEnabled ?? wishlistEnabled;

  // Order matters here. buildMenu() rebuilds the menu in a fixed order
  // from the headerMenu flags, so it can't represent a reorder or a
  // custom collection link — the structural override has to win when the
  // merchant has touched the item list.
  //
  // buildMenu applies the About/Contact/Blog toggles by construction, so
  // when the override takes over we have to filter here instead, the way
  // the live storefront does.
  const previewHeaderItems = draft.headerItemsOverride
    ? draft.headerItemsOverride.filter((it: { label: string; href: string }) =>
        isNavItemVisible(it, draft.headerMenu),
      )
    : (buildMenu(draft.headerMenu) ?? headerItems);
  const focusedField: string | null | undefined = draft?.focusedField;

  // Announcements bring their own first screen (AnnouncementPreview): a
  // popup has to sit over what's in view, not halfway down a long page.
  if (section === "announcements") {
    return (
      <div
        className="light-scope col-span-7 bg-muted/30 overflow-auto"
        style={previewThemeVars}
      >
        {children}
      </div>
    );
  }

  // SEO edits don't affect the storefront's visual layout — show just the
  // search-result card at the top instead of making merchants scroll past
  // the whole page to find it at the bottom.
  if (section === "seo") {
    return (
      <div
        className="light-scope col-span-7 bg-muted/30 overflow-auto"
        style={previewThemeVars}
      >
        <div className="p-2">
          <div className="mx-auto max-w-[1100px]">{seoCard}</div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="light-scope relative col-span-7 bg-muted/30 overflow-auto"
      style={previewThemeVars}
    >
      <div className="p-2">
        <div
          className={cn(
            "mx-auto space-y-4 transition-[max-width] duration-200",
            breakpoint === "desktop" && "max-w-[1100px]",
          )}
          style={
            breakpoint !== "desktop"
              ? { maxWidth: BREAKPOINT_WIDTH[breakpoint] }
              : undefined
          }
        >
          <div className="rounded-xl border bg-white overflow-hidden">
            {/* Topbar */}
            {previewTopBarEnabled && (
              <div
                className={cn(
                  "px-4 py-3 text-xs border-b text-center font-bold",
                  section === "header" &&
                    "ring-inset ring-2 ring-muted-foreground/30 ",
                  fieldHighlightClass(
                    focusedField,
                    "header.announcementText",
                  ),
                  fieldHighlightClass(focusedField, "theme.primaryColor"),
                )}
                style={{
                  backgroundColor: "hsl(var(--preview-primary))",
                  color: "hsl(var(--preview-primary-foreground))",
                }}
              >
                {previewTopBarText}
              </div>
            )}

            {/* Header */}
            {navEnabled && isBalogun(themeKey) ? (
              <BalogunHeaderPreview
                logoUrl={previewLogo}
                storeName={storeName}
                plate={draft.headerLogoPlate !== false}
                place={draft.headerPlace?.text}
                items={previewHeaderItems}
                phone={breakpoint === "mobile"}
                editing={section === "header"}
                focusedField={focusedField}
              />
            ) : null}
            {navEnabled && !isBalogun(themeKey) && (
              <div
                className={cn(
                  "flex items-center px-4 py-3 gap-4",
                  booking && "[&_button]:text-inherit [&_nav]:text-inherit",
                  section === "header" &&
                    "ring-inset ring-2 ring-muted-foreground/30",
                )}
                style={headerStyle}
              >
                {/* Left: Logo */}
                <div className="flex items-center gap-3 shrink-0">
                  {previewLogo ? (
                    <AppImage
                      width={160}
                      height={28}
                      src={previewLogo}
                      alt={`${storeName} logo`}
                      className={cn("h-7 w-auto", suku && "bg-white p-1")}
                    />
                  ) : booking ? (
                    <div className="text-sm font-semibold">{storeName}</div>
                  ) : (
                    <div className="h-7 w-24 rounded bg-muted" />
                  )}
                </div>

                {/* Center: Nav — hidden at the simulated mobile width, like the real storefront */}
                {/* min-w-0 lets this shrink below its content width so the
                    nav scrolls instead of squeezing the logo and icons. */}
                <div className="flex-1 min-w-0 flex justify-center">
                  <nav
                    className={cn(
                      // Tracks the storefront's nav sizing (desktop-nav-two)
                      // so the preview keeps reflecting real proportions.
                      "items-center gap-5 text-base text-muted-foreground",
                      // Without nowrap/shrink-0, long menus compress each
                      // item until multi-word labels break mid-name
                      // ("About / Us"). Overflowing horizontally keeps
                      // every label readable at any item count.
                      "max-w-full overflow-x-auto whitespace-nowrap",
                      "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                      breakpoint === "mobile" ? "hidden" : "flex",
                    )}
                  >
                    {previewHeaderItems.map((it: any, idx: number) => (
                      <span
                        key={idx}
                        className="shrink-0 hover:text-foreground cursor-default"
                      >
                        {it.label}
                      </span>
                    ))}
                  </nav>
                </div>

                {/* Right: Icons */}
                <div className="flex items-center gap-2 shrink-0">
                  {booking ? null : (
                    <HeaderIcon label="Search">
                      <Search className="size-4" />
                    </HeaderIcon>
                  )}

                  <HeaderIcon label="Account">
                    <User className="size-4" />
                  </HeaderIcon>

                  <HeaderIcon label="Cart">
                    <ShoppingCart className="size-4" />
                  </HeaderIcon>

                  {previewWishlist && (
                    <HeaderIcon label="Wishlist">
                      <Heart className="size-4" />
                    </HeaderIcon>
                  )}

                  {booking && breakpoint !== "mobile" ? (
                    <span
                      className={cn(
                        "px-3 py-1.5 text-xs font-medium",
                        suku
                          ? "bg-white text-neutral-900"
                          : "rounded bg-neutral-900 text-white",
                      )}
                    >
                      {suku ? "Book" : "Book now"}
                    </span>
                  ) : null}
                </div>
              </div>
            )}

            {/* Page body */}
            <div>{children}</div>

            {/* Footer */}
            <div
              className={cn(
                "border-t px-4 py-4 space-y-3",
                booking && "[&_.text-muted-foreground]:text-inherit",
                booking && !suku && "bg-neutral-900 text-white",
                section === "footer" &&
                  "ring-inset ring-2 ring-muted-foreground/30",
              )}
              style={bandStyle}
            >
              <div className="text-sm font-semibold">
                {(section === "footer"
                  ? draft.footerBlurb
                  : footer?.brand?.blurb) ||
                  (booking ? storeName : "Footer description...")}
              </div>

              <div
                className={cn(
                  "grid gap-4",
                  breakpoint === "mobile" ? "grid-cols-1" : "grid-cols-3",
                )}
              >
                {(footer?.columns ?? [])
                  .slice(0, 3)
                  .map((col: any, idx: number) => (
                    <div key={idx}>
                      <div className="text-xs font-semibold mb-2">
                        {col.title}
                      </div>
                      <div className="space-y-1">
                        {(col.links ?? [])
                          .slice(0, 4)
                          .map((l: any, i: number) => (
                            <div
                              key={i}
                              className="text-xs text-muted-foreground"
                            >
                              {l.label}
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
              </div>

              {/* Newsletter signup */}
              {!booking &&
                (section === "footer"
                  ? draft.footerNewsletterEnabled
                  : !!footer?.newsletter?.enabled) && (
                <div
                  className={cn(
                    "space-y-2 rounded-lg border bg-muted/30 p-3",
                    section === "footer" &&
                      "ring-inset ring-2 ring-muted-foreground/30",
                  )}
                >
                  <div className="text-xs font-medium">
                    {footer?.newsletter?.title || "Subscribe to our emails"}
                  </div>
                  <div className="text-[12px] text-muted-foreground">
                    {footer?.newsletter?.description ||
                      "Get news and updates."}
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex-1 flex items-center gap-2 rounded-md border bg-white px-3 py-2">
                      <Mail className="size-3.5 text-muted-foreground shrink-0" />
                      <span className="text-xs text-muted-foreground">
                        {footer?.newsletter?.placeholder || "Email"}
                      </span>
                    </div>
                    <span
                      className="shrink-0 rounded-md px-3 py-2 text-[12px] font-medium"
                      style={{
                        backgroundColor: "hsl(var(--preview-primary))",
                        color: "hsl(var(--preview-primary-foreground))",
                      }}
                    >
                      {footer?.newsletter?.ctaLabel || "Subscribe"}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                <span>
                  {footer?.bottomBar?.leftText?.replace(
                    "{year}",
                    String(new Date().getFullYear()),
                  )}
                </span>
                {booking ? null : (
                  <span>
                    {footer?.bottomBar?.payments?.enabled
                      ? "Payments on"
                      : "Payments off"}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* WhatsApp chat bubble — floats over the preview, like it does on the live storefront */}
      {(section === "footer"
        ? draft.footerWhatsappEnabled
        : !!footer?.whatsapp?.enabled) && (
        <div
          className={cn(
            "sticky bottom-4 z-10 flex justify-end pointer-events-none pr-4",
          )}
        >
          <div
            className={cn(
              "pointer-events-auto flex size-12 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg",
              section === "footer" &&
                "ring-2 ring-offset-2 ring-muted-foreground/30",
            )}
          >
            <FaWhatsapp className="size-6" />
          </div>
        </div>
      )}
    </div>
  );
}

function HeaderIcon({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex h-5 w-5 items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 transition"
    >
      {children}
    </button>
  );
}
