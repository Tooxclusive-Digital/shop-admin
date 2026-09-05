"use client";

import * as React from "react";
import { useAutosaveDraft } from "../context/autosave-context";
import { LayoutChoiceCards } from "./layout-choice-cards";
import { LabeledSwitch, Panel } from "../helpers/helpers";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

type GalleryVariant = "V1" | "V2" | "V3";
type RecommendationsVariant = "STACKED" | "TABBED";

/**
 * Product page settings — the PDP had no editor at all, so every one of
 * these could previously only be changed by editing the theme preset in
 * the database.
 *
 * `productDetails.context` (CART vs QUOTE) is deliberately NOT exposed.
 * QUOTE replaces add-to-cart with a quote request, so a merchant who
 * toggled it would silently stop their own store taking orders. It stays
 * a per-theme setting for the storefronts built around it.
 */
export function ProductPageEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();

  const product = resolved.ui?.product;

  const galleryVariant = (draft.pdpGalleryVariant ??
    product?.galleryVariant ??
    "V1") as GalleryVariant;

  const showInfoSections =
    draft.pdpShowInfoSections ??
    product?.productDetails?.showInfoSections ??
    false;

  const recommendationsVariant = (draft.pdpRecommendationsVariant ??
    product?.recommendations?.variant ??
    "STACKED") as RecommendationsVariant;

  return (
    <>
      <Panel
        title="Product gallery"
        description="How a product's photos are laid out."
      >
        <LayoutChoiceCards
          options={[
            {
              value: "V1" as const,
              label: "Thumbnails left",
              diagram: "galleryThumbsLeft",
            },
            {
              value: "V2" as const,
              label: "Thumbnails right",
              diagram: "galleryThumbsRight",
            },
            {
              value: "V3" as const,
              label: "Single image",
              diagram: "gallerySingle",
            },
          ]}
          value={galleryVariant}
          onChange={(v) => {
            setDraft((d) => ({ ...d, pdpGalleryVariant: v }));
            autosave(
              { ui: { product: { galleryVariant: v } } },
              { debounceMs: 500 },
            );
          }}
        />
      </Panel>

      <Panel
        title="Product description"
        description="Where the description, details and delivery info appear."
      >
        <LabeledSwitch
          label="Show details beside the price"
          checked={showInfoSections}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, pdpShowInfoSections: v }));
            autosave(
              {
                ui: {
                  product: { productDetails: { showInfoSections: v } },
                },
              },
              { debounceMs: 500 },
            );
          }}
        />

        {/* Says what the OTHER state does, since a switch only labels the
            state it is in. The two are exclusive: the description cannot
            appear in both places at once. */}
        <p className="text-xs text-muted-foreground">
          {showInfoSections
            ? "Details sit next to the price as expandable sections, and only reviews show below the gallery."
            : "Details and reviews share tabs below the gallery."}
        </p>
      </Panel>

      <Panel
        title="Related & recently viewed"
        description="Shown at the bottom of a product page."
      >
        <LayoutChoiceCards
          options={[
            { value: "STACKED" as const, label: "Stacked", diagram: "stacked" },
            { value: "TABBED" as const, label: "Tabbed", diagram: "tabs" },
          ]}
          value={recommendationsVariant}
          onChange={(v) => {
            setDraft((d) => ({ ...d, pdpRecommendationsVariant: v }));
            autosave(
              { ui: { product: { recommendations: { variant: v } } } },
              { debounceMs: 500 },
            );
          }}
        />
      </Panel>
    </>
  );
}
