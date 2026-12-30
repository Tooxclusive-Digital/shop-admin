/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  Panel,
  LabeledInput,
  findSectionIndex,
  mergeAtIndex,
} from "../helpers/helpers";
import { useAutosaveDraft } from "../context/autosave-context";
import {
  HomepageSectionBoard,
  RAIL_TYPES,
  type RailKind,
} from "./homepage-section-board";
import { LayoutChoiceCards } from "./layout-choice-cards";
import { CategoryShowcaseBoard } from "./category-showcase-board";
import { FeaturedServicesBoard } from "./featured-services-board";
import { ImageTextBoard } from "./image-text-board";
import { TestimonialsBoard } from "./testimonials-board";
import { BookingSectionsBoard } from "./booking-sections-board";
import { HomeList } from "./home-list";
import { useEditing } from "../context/editing-context";
import { heroPayload } from "../draft/hero-draft";
import {
  HERO,
  isEditable,
  sectionTypeOf,
  type HomeRow,
} from "../helpers/home-parts";
import { GetTheLookBoard } from "./get-the-look-board";
import { ShopTheLookBoard } from "./shop-the-look-board";
import { TextColumnsBoard } from "./text-columns-board";
import { ShopByPriceBoard } from "./shop-by-price-board";
import { BedHomeBoards } from "./bed-home-boards";
import {
  isAdire,
  showsProductBesidePhoto,
  isBookingTheme,
} from "./theme-parts";

/**
 * Categories shown on the storefront come from the store's real catalog —
 * fetched programmatically by the client (see `listStorefrontCategories`),
 * not from this section's config. The `categories` field on the config type
 * is dead weight the live storefront never reads. So this editor only
 * exposes title/subtitle (the two fields that are actually respected).
 */
function TopCategoriesEditor({
  sections,
  draftOverride,
  onDraftChange,
  autosaveSections,
}: {
  sections: any[];
  draftOverride?: { title?: string; subtitle?: string };
  onDraftChange: (patch: { title?: string; subtitle?: string }) => void;
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const idx = findSectionIndex(sections, "topCategories");
  const base = idx >= 0 ? sections[idx] : null;

  const title = draftOverride?.title ?? base?.title ?? "";
  const subtitle = draftOverride?.subtitle ?? base?.subtitle ?? "";

  if (idx < 0) return null;

  function saveWith(overrides: { title?: string; subtitle?: string }) {
    const next = mergeAtIndex(sections, idx, {
      title: overrides.title ?? title,
      subtitle: overrides.subtitle ?? subtitle,
    });
    autosaveSections(next);
  }

  return (
    <Panel description="Your categories show here by themselves. Change their photos in Products.">
      <LabeledInput
        label="Title"
        value={title}
        onChange={(v) => {
          onDraftChange({ title: v });
          saveWith({ title: v });
        }}
      />
      <LabeledInput
        label="Line under it"
        value={subtitle}
        onChange={(v) => {
          onDraftChange({ subtitle: v });
          saveWith({ subtitle: v });
        }}
      />
    </Panel>
  );
}

// Category showcases belong above the product tabs/rails section.
// Showcases created before that ordering rule existed may still be saved
// after it — this puts them back in the right place (preserving relative
// order otherwise) so old stores don't need a manual reorder.
function normalizeSectionOrder(sections: any[]): any[] {
  const showcaseIdx = sections.findIndex((s) => s?.type === "categoryShowcase");
  const tabsOrRailIdx = sections.findIndex(
    (s) =>
      s?.type === "productTabs" || (s?.type && RAIL_TYPES.includes(s.type)),
  );
  if (showcaseIdx === -1 || tabsOrRailIdx === -1) return sections;
  if (showcaseIdx < tabsOrRailIdx) return sections;

  const showcases = sections.filter((s) => s?.type === "categoryShowcase");
  const rest = sections.filter((s) => s?.type !== "categoryShowcase");
  const restTabsOrRailIdx = rest.findIndex(
    (s) =>
      s?.type === "productTabs" || (s?.type && RAIL_TYPES.includes(s.type)),
  );
  return [
    ...rest.slice(0, restTabsOrRailIdx),
    ...showcases,
    ...rest.slice(restTabsOrRailIdx),
  ];
}

export function HomepageSectionsEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const themeKey = resolved.meta?.themeKey;
  const adire = isAdire(themeKey);
  const { homePart } = useEditing();

  const resolvedSections: any[] = Array.isArray(resolved?.pages?.home?.sections)
    ? (resolved.pages.home.sections as any[])
    : [];
  // Structural edits (reorder, category rail/grid toggle, product
  // rails/tabs toggle) are applied to this local override immediately, so
  // the preview reflects the new structure without waiting on the autosave
  // round-trip. Falls back to the resolved (saved) sections otherwise.
  const sections: any[] =
    draft.homeSectionsOverride ?? normalizeSectionOrder(resolvedSections);

  const sectionsDraft = draft.homeSectionsDraft ?? {};

  function autosaveSections(next: any[], opts?: { debounceMs?: number }) {
    setDraft((d) => ({ ...d, homeSectionsOverride: next }));
    autosave(
      { pages: { home: { sections: next } } },
      { debounceMs: opts?.debounceMs ?? 800 },
    );
  }

  // If the saved order needed fixing, persist the corrected order once so
  // it's not silently re-normalized (and re-diffed) on every load.
  React.useEffect(() => {
    if (draft.homeSectionsOverride) return;
    const normalized = normalizeSectionOrder(resolvedSections);
    if (normalized !== resolvedSections) {
      autosaveSections(normalized, { debounceMs: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedSections]);

  function patchSectionDraft(type: string, patch: Record<string, unknown>) {
    setDraft((d) => ({
      ...d,
      homeSectionsDraft: {
        ...d.homeSectionsDraft,
        [type]: { ...d.homeSectionsDraft?.[type], ...patch },
      },
    }));
  }

  const hasCategorySection = findSectionIndex(sections, "topCategories") >= 0;
  // Suku and Asiko draw their shop as one section, so tabs are offered only
  // to a shop that already has them on, as the way back.
  const hasTabsCandidate =
    (!isBookingTheme(themeKey) ||
      sections.some((s) => s?.type === "productTabs" && s.enabled !== false)) &&
    sections.some((s) => s?.type && RAIL_TYPES.includes(s.type));

  // Category display: rail (topCategories) vs grid (productCategoryGrid) —
  // both present the same category links, so the editor exposes them as a
  // single choice rather than two separate sections to configure.
  const categoryMode: "rail" | "grid" = sections.some(
    (s) => s?.type === "productCategoryGrid" && s.enabled !== false,
  )
    ? "grid"
    : "rail";

  function setCategoryMode(mode: "rail" | "grid") {
    let next = sections.map((s) => {
      if (s?.type === "topCategories")
        return { ...s, enabled: mode === "rail" };
      if (s?.type === "productCategoryGrid")
        return { ...s, enabled: mode === "grid" };
      return s;
    });

    // Themes usually ship only the rail — synthesise the grid section from
    // it the first time the merchant switches, so it isn't empty.
    if (
      mode === "grid" &&
      !next.some((s) => s?.type === "productCategoryGrid")
    ) {
      const railIdx = next.findIndex((s) => s?.type === "topCategories");
      const rail = next[railIdx];
      if (rail) {
        const grid = {
          type: "productCategoryGrid",
          enabled: true,
          title: rail.title,
          subtitle: rail.subtitle,
          categories: rail.categories ?? [],
        };
        next = [
          ...next.slice(0, railIdx + 1),
          grid,
          ...next.slice(railIdx + 1),
        ];
      }
    }

    autosaveSections(next, { debounceMs: 0 });
  }

  // New arrivals / Deals / Best sellers: shown either as three stacked
  // rails or as one section with tabs (productTabs) — same content, two
  // presentations, collapsed into a single choice.
  const presentationMode: "stacked" | "tabs" = sections.some(
    (s) => s?.type === "productTabs" && s.enabled !== false,
  )
    ? "tabs"
    : "stacked";

  function setPresentationMode(mode: "stacked" | "tabs") {
    let next = sections.map((s) => {
      if (s?.type === "productTabs") return { ...s, enabled: mode === "tabs" };
      if (s?.type && RAIL_TYPES.includes(s.type))
        return { ...s, enabled: mode === "stacked" };
      return s;
    });

    // Themes usually ship only the rails — synthesise a productTabs section
    // from them the first time the merchant switches to tabs.
    if (mode === "tabs" && !next.some((s) => s?.type === "productTabs")) {
      const railIdx = next.findIndex(
        (s) => s?.type && RAIL_TYPES.includes(s.type),
      );
      if (railIdx >= 0) {
        const railMeta: Record<RailKind, { label: string }> = {
          latestProducts: { label: "New arrivals" },
          onSaleProducts: { label: "Deals & Discounts" },
          bestSellersProducts: { label: "Best sellers" },
        };
        const tabs = RAIL_TYPES.map((kind) => {
          const rail = next.find((s) => s?.type === kind);
          return {
            key: kind,
            label: rail?.title || railMeta[kind].label,
            limit: rail?.limit ?? 6,
          };
        });
        const tabsSection = {
          type: "productTabs",
          enabled: true,
          title: "",
          subtitle: "",
          tabs,
        };
        next = [
          ...next.slice(0, railIdx + 1),
          tabsSection,
          ...next.slice(railIdx + 1),
        ];
      }
    }

    autosaveSections(next, { debounceMs: 0 });
  }

  const group = homePart?.group;

  const setHeroShown = (heroEnabled: boolean) => {
    setDraft((d) => ({ ...d, heroEnabled }));
    autosave(
      { pages: { home: { hero: heroPayload({ ...draft, heroEnabled }) } } },
      { debounceMs: 0 },
    );
  };

  const setShown = (row: HomeRow, enabled: boolean) => {
    patchSectionDraft(row.type, { enabled });
    autosaveSections(
      sections.map((s, i) => (i === row.index ? { ...s, enabled } : s)),
      { debounceMs: 0 },
    );
  };

  if (!group || (group !== HERO && !isEditable(sectionTypeOf(group))))
    return (
      <HomeList
        sections={sections}
        autosaveSections={autosaveSections}
        themeKey={themeKey}
        heroShown={draft.heroEnabled}
        onHeroShown={setHeroShown}
        onShown={setShown}
      />
    );

  return (
    <div className="space-y-6">
      <BedHomeBoards
        only={group}
        sections={sections}
        autosaveSections={autosaveSections}
      />

      {group === "topCategories" ? (
        <TopCategoriesEditor
          sections={sections}
          draftOverride={sectionsDraft.topCategories}
          onDraftChange={(patch) => patchSectionDraft("topCategories", patch)}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "topCategories" && hasCategorySection && (
        <div className="space-y-2">
          <div className="text-xs font-medium">How categories are shown</div>
          <LayoutChoiceCards
            options={[
              {
                value: "rail" as const,
                label: adire ? "Large names" : "Scrolling row",
                diagram: adire ? "names" : "rail",
              },
              {
                value: "grid" as const,
                label: adire ? "Photos" : "Grid of cards",
                diagram: "grid",
              },
            ]}
            value={categoryMode}
            onChange={setCategoryMode}
          />
        </div>
      )}

      {group === "categoryShowcase" ? (
        <CategoryShowcaseBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "featuredServices" && (
        <FeaturedServicesBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      )}

      <BookingSectionsBoard
        only={group}
        sections={sections}
        autosaveSections={autosaveSections}
      />

      {group === "getTheLook" ? (
        <GetTheLookBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "shopByPrice" ? (
        <ShopByPriceBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "shopTheLook" ? (
        <ShopTheLookBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "featureShowcase" ? (
        <ImageTextBoard
          sections={sections}
          autosaveSections={autosaveSections}
          withProduct={showsProductBesidePhoto(themeKey)}
        />
      ) : null}

      {group === "textColumns" ? (
        <TextColumnsBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "testimonials" ? (
        <TestimonialsBoard
          sections={sections}
          autosaveSections={autosaveSections}
        />
      ) : null}

      {group === "productRows" && hasTabsCandidate && (
        <div
          className={`space-y-4 ${presentationMode === "stacked" ? "" : "pb-10"}`}
        >
          <div className="text-xs font-medium">How your products are shown</div>
          <LayoutChoiceCards
            options={[
              {
                value: "stacked" as const,
                label: "One row each",
                diagram: "stacked",
              },
              {
                value: "tabs" as const,
                label: "One row with tabs",
                diagram: "tabs",
              },
            ]}
            value={presentationMode}
            onChange={setPresentationMode}
          />
        </div>
      )}

      {group === "productRows" && presentationMode === "stacked" && (
        <HomepageSectionBoard
          sections={sections}
          draftBySections={sectionsDraft}
          onDraftChange={(kind, patch) => patchSectionDraft(kind, patch)}
          autosaveSections={autosaveSections}
        />
      )}
    </div>
  );
}
