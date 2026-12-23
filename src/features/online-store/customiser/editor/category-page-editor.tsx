"use client";

import * as React from "react";
import Link from "next/link";
import { useAutosaveDraft } from "../context/autosave-context";
import { LabeledSwitch, Panel } from "../helpers/helpers";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";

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
              largePhotos
                ? "The first product is large, then another every few products."
                : "Every photo is the same size."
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
          </p>
        </div>
      </Panel>
    </div>
  );
}
