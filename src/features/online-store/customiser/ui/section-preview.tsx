// section-preview.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import type { StorefrontSectionId } from "./customiser-nav";
import GeneralPreview from "../previews/general-preview";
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

/**
 * A drawing of the shop from the draft. It stands in where the shop itself
 * can't be shown, and is all there is for popups and Google.
 */
export function SectionPreview({
  section,
  resolved,
  draft,
  breakpoint = "desktop",
}: {
  section: StorefrontSectionId;
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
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

  return (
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
  );
}
