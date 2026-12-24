"use client";

import * as React from "react";
import Link from "next/link";
import { useAutosaveDraft } from "../context/autosave-context";
import { LabeledSwitch, Panel } from "../helpers/helpers";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { isLsaHome } from "./theme-parts";

/** Category page settings, for themes with a category page of their own. */
export function CategoryPageEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  // On until the merchant switches it off, as on the storefront.
  const largePhotos =
    draft.categoryLargePhotos ??
    resolved.pages?.collections?.ui?.largePhotos ??
    true;

  const lsa = isLsaHome(resolved.meta?.themeKey);
  const saved = resolved.pages?.collections?.ui;
  const colourRow = draft.categoryColourRow ?? saved?.colourRow ?? true;
  const nearby = draft.categoryNearby ?? saved?.nearby ?? true;

  return (
    <div className="space-y-6">
      <Panel
        title="Product photos"
        description="How the products in a category are laid out."
      >
        <div className="space-y-3 pt-3">
          <LabeledSwitch
            label="Show some photos large"
            description={
              !largePhotos
                ? "Every photo is the same size."
                : lsa
                  ? "The first product is large, and one more further down."
                  : "The first product is large, then another every few products."
            }
            checked={largePhotos}
            onCheckedChange={(v) => {
              setDraft((d) => ({ ...d, categoryLargePhotos: v }));
              autosave(
                { pages: { collections: { ui: { largePhotos: v } } } },
                { debounceMs: 500 },
              );
            }}
          />
          <p className="text-xs text-muted-foreground">
            Products follow the order you set in each category. Open a category
            in{" "}
            <Link
              href="/products/categories"
              className="font-medium text-foreground underline underline-offset-2"
            >
              Categories
            </Link>{" "}
            to pin a product or drag it to a new place.
            {lsa
              ? " Products that are sold out or have no photo come after the rest."
              : null}
          </p>
        </div>
      </Panel>
      {lsa ? (
        <Panel
          title="Around the products"
          description="What shoppers can use above and below them."
        >
          <div className="space-y-4 pt-3">
            <LabeledSwitch
              label="Colours to pick from"
              description={
                colourRow
                  ? "A line of colours above the products, in categories where enough of them come in colours."
                  : "Shoppers can still pick a colour on each product."
              }
              checked={colourRow}
              onCheckedChange={(v) => {
                setDraft((d) => ({ ...d, categoryColourRow: v }));
                autosave(
                  { pages: { collections: { ui: { colourRow: v } } } },
                  { debounceMs: 500 },
                );
              }}
            />
            <LabeledSwitch
              label="More categories"
              description={
                nearby
                  ? "Up to four other categories at the bottom of the page."
                  : "The page ends after the products."
              }
              checked={nearby}
              onCheckedChange={(v) => {
                setDraft((d) => ({ ...d, categoryNearby: v }));
                autosave(
                  { pages: { collections: { ui: { nearby: v } } } },
                  { debounceMs: 500 },
                );
              }}
            />
          </div>
        </Panel>
      ) : null}
    </div>
  );
}
