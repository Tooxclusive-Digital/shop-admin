"use client";

import * as React from "react";
import { Textarea } from "@/shared/ui/textarea";
import { useAutosaveDraft } from "../context/autosave-context";
import { LabeledInput, LabeledSwitch, Panel } from "../helpers/helpers";
import { productPageOf } from "../helpers/product-page";
import type { DraftState } from "../types/customiser.type";
import type {
  ResolvedStorefrontConfig,
  UiProductPage,
} from "../types/storefront-config.types";
import { ImageField } from "./image-field";
import { LayoutChoiceCards } from "./layout-choice-cards";
import { ProductNotesList } from "./product-notes-list";
import { isAdire } from "./theme-parts";

/** Product page settings for the themes with a product page of their own:
 *  Adire and Balogun. */
export function OwnProductPageEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const page = productPageOf(resolved, draft);
  const adire = isAdire(resolved.meta?.themeKey);
  const oneAtATime =
    (draft.pdpGalleryVariant ?? resolved.ui?.product?.galleryVariant) === "V3";

  const save = (changes: UiProductPage, debounceMs = 500) => {
    setDraft((d) => ({
      ...d,
      productPage: {
        ...d.productPage,
        ...changes,
        ...(changes.sizeGuide
          ? {
              sizeGuide: { ...d.productPage?.sizeGuide, ...changes.sizeGuide },
            }
          : {}),
      },
    }));
    autosave({ ui: { product: { page: changes } } }, { debounceMs });
  };

  return (
    <div className="space-y-6">
      {adire ? (
        <Panel
          title="Product photos"
          description="On phones, shoppers swipe through the photos either way."
        >
          <div className="pt-3">
            <LayoutChoiceCards
              options={[
                {
                  value: "V2" as const,
                  label: "All photos",
                  diagram: "galleryWall",
                },
                {
                  value: "V3" as const,
                  label: "One at a time",
                  diagram: "gallerySingle",
                },
              ]}
              value={oneAtATime ? "V3" : "V2"}
              onChange={(v) => {
                setDraft((d) => ({ ...d, pdpGalleryVariant: v }));
                autosave(
                  { ui: { product: { galleryVariant: v } } },
                  { debounceMs: 500 },
                );
              }}
            />
          </div>
        </Panel>
      ) : null}

      <Panel
        title="Notes under the button"
        description="Short answers for every product: how long delivery takes, where to collect, how to return something. If you have a refund policy, a link to it is added for you."
      >
        <div className="space-y-3 pt-3">
          <ProductNotesList
            notes={page.notes ?? []}
            onChange={(notes, debounceMs) => save({ notes }, debounceMs)}
          />
          <LabeledSwitch
            label="Ask the shop"
            description="Opens your chat assistant, or WhatsApp if you don't use one."
            checked={page.askShop !== false}
            onCheckedChange={(v) => save({ askShop: v })}
          />
        </div>
      </Panel>

      <Panel
        title="Size guide"
        description="Opens from a link beside the sizes. Hidden until you add a picture or some text."
      >
        <div className="space-y-3 pt-3">
          <ImageField
            label="Picture"
            image={page.sizeGuide?.image}
            alt="Size guide"
            folder="size-guide"
            tag="size-guide"
            description="A size chart, or a picture of how to measure."
            onChange={(image) =>
              save({ sizeGuide: { image: image ?? { src: "", alt: "" } } }, 0)
            }
          />
          <div className="space-y-1">
            <div className="text-xs font-medium">Text</div>
            <Textarea
              aria-label="Size guide text"
              rows={4}
              value={page.sizeGuide?.text ?? ""}
              placeholder="How your sizes run, and what to do between two sizes."
              onChange={(e) => save({ sizeGuide: { text: e.target.value } })}
            />
          </div>
        </div>
      </Panel>

      <Panel
        title="More products"
        description="Shown at the bottom of a product page."
      >
        <div className="space-y-3 pt-3">
          <LabeledInput
            label="Heading for suggested products"
            value={page.suggestionsTitle ?? ""}
            placeholder={adire ? "Goes well with" : "You may also like"}
            onChange={(v) => save({ suggestionsTitle: v })}
          />
          <LabeledSwitch
            label="Show what the shopper looked at"
            description="The last few products they opened."
            checked={page.recentlyViewed !== false}
            onCheckedChange={(v) => save({ recentlyViewed: v })}
          />
        </div>
      </Panel>
    </div>
  );
}
