// section-preview.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import type { StorefrontSectionId } from "./customiser-sidebar";
import GeneralPreview from "../previews/general-preview";
import { EditorPanel } from "../editor/editor-panel";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { hexToHslParts, pickForegroundForHex } from "../helpers/color";
import type { DraftState, PreviewBreakpoint } from "../types/customiser.type";
import { AboutPreview } from "../previews/about-preview";
import { ContactPreview } from "../previews/contact-preview";
import { ServicesPreview } from "../previews/services-preview";
import { CategoryPagePreview } from "../previews/category-page-preview";
import { ShopPagePreview } from "../previews/shop-page-preview";
import { isAdire, isBalogun } from "../editor/theme-parts";
import { BalogunProductPagePreview } from "../previews/balogun-product-page-preview";
import { AdireProductPagePreview } from "../previews/adire-product-page-preview";
import { ProductPagePreview } from "../previews/product-page-preview";
import { PreviewShell } from "../previews/preview-shell";
import { GoogleSerpPreview } from "../previews/google-serp-preview";
import { AnnouncementPreview } from "../previews/announcement-preview";
import { useLiveStoreUrl } from "../hooks/use-live-store-url";
import { Button } from "@/shared/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/shared/ui/sheet";
import { SlidersHorizontal } from "lucide-react";

export function SectionPreview({
  section,
  resolved,
  draft,
  setDraft,
  editorOpen,
  setEditorOpen,
  breakpoint = "desktop",
}: {
  section: StorefrontSectionId;
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState | null>>;
  editorOpen: boolean;
  setEditorOpen: (open: boolean) => void;
  breakpoint?: PreviewBreakpoint;
}) {
  const storeName = resolved?.store?.name ?? "Store";
  const logoUrl = resolved?.theme?.assets?.logoUrl ?? "";
  const topBar = resolved?.header?.topBar;
  const headerItems = resolved?.header?.nav?.items ?? [];
  const navEnabled = !!resolved?.header?.nav?.enabled;
  const hero = resolved?.pages?.home?.hero;
  // Prefer the local structural override (set by HomepageSectionsEditor for
  // reorders / category rail-vs-grid / product rails-vs-tabs toggles) so
  // the preview reflects the new structure immediately, without waiting on
  // the autosave round-trip and the resolved config catching up.
  const homeSections =
    draft.homeSectionsOverride ?? resolved?.pages?.home?.sections ?? [];
  const footer = resolved?.footer;
  const seo = resolved?.seo;
  const { url: liveStoreUrl } = useLiveStoreUrl(resolved?.store?.id);
  const previewDomain = liveStoreUrl
    ? liveStoreUrl.replace(/^https?:\/\//, "")
    : "yourstore.com";

  const primaryHex =
    (draft.primaryColor as any) ||
    resolved?.theme?.colors?.light?.primary ||
    "#000000";

  const primaryHsl = hexToHslParts(primaryHex);
  const primaryFg = pickForegroundForHex(primaryHex);

  const previewSeoTitle =
    section === "seo" ? draft.seoTitle : (seo?.title ?? "");
  const previewSeoDescription =
    section === "seo" ? draft.seoDescription : (seo?.description ?? "");

  const previewFavicon = draft.seoFaviconPng ?? resolved?.seo?.favicon.png;

  const balogun = isBalogun(resolved.meta?.themeKey);
  const accentHsl = balogun ? hexToHslParts(draft.accentColor) : null;

  const previewThemeVars = primaryHsl
    ? ({
        ["--preview-primary" as any]: primaryHsl,
        ["--preview-primary-foreground" as any]: primaryFg,
        ...(accentHsl
          ? {
              ["--preview-accent" as any]: accentHsl,
              ["--preview-accent-foreground" as any]: pickForegroundForHex(
                draft.accentColor,
              ),
            }
          : {}),
      } as React.CSSProperties)
    : undefined;

  const body =
    section === "announcements" ? (
      <AnnouncementPreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "about" ? (
      <AboutPreview resolved={resolved} draft={draft} breakpoint={breakpoint} />
    ) : section === "contact" ? (
      <ContactPreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "categoryPage" ? (
      <CategoryPagePreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "shopPage" ? (
      <ShopPagePreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "productPage" && isAdire(resolved.meta?.themeKey) ? (
      <AdireProductPagePreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "productPage" && balogun ? (
      <BalogunProductPagePreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "productPage" ? (
      <ProductPagePreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : section === "services" ? (
      <ServicesPreview
        resolved={resolved}
        draft={draft}
        breakpoint={breakpoint}
      />
    ) : (
      <GeneralPreview
        section={section}
        draft={draft}
        hero={hero}
        homeSections={homeSections}
        breakpoint={breakpoint}
        themeKey={resolved.meta?.themeKey}
      />
    );

  const seoCard = (
    <GoogleSerpPreview
      active={section === "seo"}
      siteName={storeName}
      canonicalBaseUrl={previewDomain}
      title={previewSeoTitle}
      description={
        previewSeoDescription ||
        "Discover our range of products designed to make your life better. Shop now for great deals and fast shipping."
      }
      previewFavicon={previewFavicon}
      focusedField={draft.focusedField}
    />
  );

  const editor = (
    <EditorPanel
      section={section}
      resolved={resolved}
      draft={draft}
      setDraft={(updater) => {
        setDraft((prev) => {
          if (!prev) return prev;
          return typeof updater === "function"
            ? (updater as any)(prev)
            : updater;
        });
      }}
    />
  );

  return (
    <div className="h-full w-full">
      {/* DESKTOP: split */}
      <div className="hidden md:grid h-full w-full grid-cols-12">
        {editor}

        <PreviewShell
          section={section}
          draft={draft}
          storeName={storeName}
          logoUrl={logoUrl}
          topBar={topBar}
          headerItems={headerItems}
          footer={footer}
          previewThemeVars={previewThemeVars}
          wishlistEnabled={!!draft.wishlistEnabled}
          navEnabled={navEnabled}
          themeKey={resolved.meta?.themeKey}
          seoCard={seoCard}
          breakpoint={breakpoint}
        >
          {body}
        </PreviewShell>
      </div>

      {/* MOBILE: preview first + bottom sheet editor */}
      <div className="md:hidden h-full w-full flex flex-col">
        {/* Top bar */}
        <div className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur">
          <div className="flex items-center justify-end px-3 py-2">
            <Sheet open={editorOpen} onOpenChange={setEditorOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="clean"
                  className="h-9 w-9"
                  aria-label={editorOpen ? "Close editor" : "Open editor"}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </Button>
              </SheetTrigger>

              <SheetTitle className="sr-only">Edit section</SheetTitle>

              <SheetContent
                side="bottom"
                className={[
                  "p-0",
                  "h-[clamp(22rem,85dvh,44rem)]",
                  "pb-[calc(env(safe-area-inset-bottom)+0px)]",
                  "bg-white",
                ].join(" ")}
              >
                <div className="px-4 pt-3">
                  <div className="mx-auto h-1.5 w-10 rounded-full bg-muted" />
                </div>

                <div className="h-full pt-8">
                  <div className="h-full overflow-auto px-0">{editor}</div>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {/* Preview */}
        <div className="flex-1 overflow-auto">
          <PreviewShell
            section={section}
            draft={draft}
            storeName={storeName}
            logoUrl={logoUrl}
            topBar={topBar}
            headerItems={headerItems}
            footer={footer}
            previewThemeVars={previewThemeVars}
            wishlistEnabled={!!draft.wishlistEnabled}
            navEnabled={navEnabled}
            themeKey={resolved.meta?.themeKey}
            seoCard={seoCard}
          >
            {body}
          </PreviewShell>
        </div>
      </div>
    </div>
  );
}
