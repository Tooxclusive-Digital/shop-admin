/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import type { DraftState, HeroSlideDraft } from "../types/customiser.type";
import {
  LabeledChoice,
  LabeledInput,
  LabeledSwitch,
  Panel,
  useFieldFocus,
} from "../helpers/helpers";
import type {
  HeroAlign,
  HeroCtaStyle,
  HeroHeadingSize,
  HeroTextSize,
  ResolvedStorefrontConfig,
} from "../types/storefront-config.types";
import { useAutosaveDraft } from "../context/autosave-context";
import { Button } from "@/shared/ui/button";
import axios from "axios";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useSession } from "next-auth/react";
import { HeroSlideCard } from "./hero-slide-card";
import { NO_PRODUCT } from "./product-field";
import { isAdire, isAsiko, isBookingTheme } from "./theme-parts";
import { BandProducts } from "./band-products";
import { useStableKeys } from "./use-stable-keys";

const MAX_SLIDES = 5;

const EMPTY_SLIDE: HeroSlideDraft = {
  imageSrc: "",
  imageAlt: "",
  mobileSrc: "",
  heading: "",
  subtext: "",
  ctaLabel: "",
  ctaHref: "",
};

const imageAlt = (index: number) =>
  index === 0 ? "Homepage hero image" : `Homepage hero image ${index + 1}`;

/** The hero* fields are the first slide; the rest live in heroExtraSlides. */
function slidesOf(d: DraftState): HeroSlideDraft[] {
  return [
    {
      imageSrc: d.heroImageSrc,
      imageAlt: d.heroImageAlt,
      mobileSrc: d.heroImageMobileSrc ?? "",
      heading: d.heroHeading,
      subtext: d.heroSubtext,
      ctaLabel: d.heroCtaLabel,
      ctaHref: d.heroCtaHref,
      product: d.heroProduct,
      raw: d.heroFirstSlideRaw,
    },
    ...(d.heroExtraSlides ?? []),
  ];
}

function withSlides(d: DraftState, slides: HeroSlideDraft[]): DraftState {
  const [first = EMPTY_SLIDE, ...rest] = slides;
  return {
    ...d,
    heroImageSrc: first.imageSrc,
    heroImageAlt: first.imageAlt,
    heroImageMobileSrc: first.mobileSrc,
    heroImageMobileAlt: first.mobileSrc ? imageAlt(0) + " (mobile)" : "",
    heroHeading: first.heading,
    heroSubtext: first.subtext,
    heroCtaLabel: first.ctaLabel,
    heroCtaHref: first.ctaHref,
    heroFirstSlideRaw: first.raw,
    heroProduct: first.product,
    heroExtraSlides: rest,
  };
}

/** A slide as the storefront's slideshow reads it, keeping saved fields
 * the editor doesn't show (an eyebrow). */
function toSlide(s: HeroSlideDraft) {
  const raw = (s.raw ?? {}) as any;
  return {
    ...raw,
    ...(s.product ?? {}),
    image: {
      ...raw.image,
      src: s.imageSrc,
      alt: s.imageAlt,
      mobileSrc: s.mobileSrc,
    },
    content: {
      ...raw.content,
      heading: s.heading,
      description: s.subtext,
      cta: { label: s.ctaLabel, href: s.ctaHref },
    },
  };
}

/**
 * The FULL hero payload, every time, so a partial update can't wipe other
 * fields. Where the theme's hero can be a slideshow, two or more slides
 * with an image save as the slideshow (V3) and fewer as the still hero
 * (V2); a slide still waiting for its image isn't sent, since the
 * storefront can't draw it.
 */
function heroPayload(d: DraftState) {
  // Saves are merged, so taking the product off a photo (or moving another
  // photo first) has to say so. Themes without products never do.
  const product = slidesOf(d).some((s) => s.product)
    ? { ...NO_PRODUCT, ...d.heroProduct }
    : {};
  const base = {
    enabled: d.heroEnabled,
    content: {
      heading: d.heroHeading,
      description: d.heroSubtext,
      cta: { label: d.heroCtaLabel, href: d.heroCtaHref },
    },
    image: {
      src: d.heroImageSrc,
      alt: d.heroImageAlt,
      mobileSrc: d.heroImageMobileSrc ?? "",
      mobileAlt: d.heroImageMobileAlt ?? "",
      ...product,
    },
    ...(d.heroBand ? { band: d.heroBand } : {}),
    bottomStrip: {
      enabled: d.heroBottomStripEnabled,
      text: d.heroBottomStripText,
    },
    // Only the keys the merchant has set; the backend deep-merges, so
    // the theme's own layout (align, height) is kept.
    layout: {
      headingSize: d.heroHeadingSize,
      textSize: d.heroTextSize,
      ctaStyle: d.heroCtaStyle,
      // Other themes' heroes keep their own placement.
      align: d.heroSlidesSupported ? d.heroAlign : undefined,
      // Asiko's hero; unset keeps the theme's own side.
      imagePosition: d.heroImageSide,
    },
  };

  if (!d.heroSlidesSupported) return base;

  const ready = slidesOf(d).filter((s) => s.imageSrc);
  if (ready.length < 2) return { ...base, variant: "V2", slides: [] };

  const first = toSlide(ready[0]);
  return {
    ...base,
    variant: "V3",
    // The still hero's fields follow the first slide, so going back to
    // one slide shows it.
    content: { ...base.content, ...first.content },
    image: { ...base.image, ...first.image },
    slides: ready.map(toSlide),
    autoplay: {
      enabled: d.heroAutoplay ?? true,
      intervalMs: d.heroIntervalMs ?? 6000,
    },
  };
}

type ImageTarget = { slide: number; kind: "image" | "mobile" };

export function HomepageEditor({
  resolved,
  draft,
  setDraft,
}: {
  // Read for the theme key: Asiko's hero has a photo side.
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave, flush } = useAutosaveDraft();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  const [uploadFor, setUploadFor] = React.useState<number | null>(null);
  const [libraryFor, setLibraryFor] = React.useState<ImageTarget | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);

  const slides = slidesOf(draft);
  const { keys, swap, removeAt } = useStableKeys(slides.length);
  const supported = !!draft.heroSlidesSupported;
  const activeSlide = Math.min(draft.heroActiveSlide ?? 0, slides.length - 1);
  const disabled = !draft.heroEnabled;
  // Suku and Asiko set their own subtext and button; the button's words go
  // on the booking bar or the free times card. Asiko shows one photo.
  const booking = isBookingTheme(resolved.meta?.themeKey);
  const asiko = isAsiko(resolved.meta?.themeKey);
  const slideshow = supported && !asiko;
  // Balogun's hero is a band: words, with products or photos beside them.
  const band = draft.heroBand;
  // Adire and Balogun set their photos side by side with one set of words.
  const photos = supported && (isAdire(resolved.meta?.themeKey) || !!band);

  /** Applies a change to the draft and saves the whole hero from it. */
  const commit = (
    change: (d: DraftState) => DraftState,
    debounceMs = 500,
    toast = false,
  ) => {
    setDraft((d) => change(d));
    autosave(
      { pages: { home: { hero: heroPayload(change(draft)) } } },
      { debounceMs },
    );
    if (toast) flush({ toastOnSuccess: true });
  };

  const patchSlide = (
    index: number,
    changes: Partial<HeroSlideDraft>,
    debounceMs = 800,
    toast = false,
  ) =>
    commit(
      (d) =>
        withSlides(
          d,
          slidesOf(d).map((s, i) => (i === index ? { ...s, ...changes } : s)),
        ),
      debounceMs,
      toast,
    );

  const addSlide = () => {
    const index = slides.length;
    // Nothing to save until it has an image.
    setDraft((d) => ({
      ...withSlides(d, [...slidesOf(d), { ...EMPTY_SLIDE }]),
      heroActiveSlide: index,
    }));
  };

  const moveSlide = (index: number, dir: -1 | 1) => {
    const j = index + dir;
    if (j < 0 || j >= slides.length) return;
    swap(index, j);
    commit((d) => {
      const next = [...slidesOf(d)];
      [next[index], next[j]] = [next[j], next[index]];
      return {
        ...withSlides(d, next),
        heroActiveSlide: d.heroActiveSlide === index ? j : d.heroActiveSlide,
      };
    }, 0);
  };

  const removeSlide = (index: number) => {
    removeAt(index);
    commit(
      (d) => ({
        ...withSlides(
          d,
          slidesOf(d).filter((_, i) => i !== index),
        ),
        heroActiveSlide: Math.max(0, index - 1),
      }),
      0,
    );
  };

  const setImage = (target: ImageTarget, url: string) =>
    patchSlide(
      target.slide,
      target.kind === "image"
        ? { imageSrc: url, imageAlt: imageAlt(target.slide) }
        : { mobileSrc: url },
      0,
      true,
    );

  const pickFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (url && libraryFor) setImage(libraryFor, url);
    setLibraryFor(null);
  };

  return (
    <div className="space-y-10">
      <Panel
        title="Homepage hero"
        description="The big banner your visitors see first."
      >
        <LabeledSwitch
          label="Show hero section"
          checked={draft.heroEnabled}
          onCheckedChange={(v) =>
            commit((d) => ({ ...d, heroEnabled: v }), 500)
          }
        />

        {/* Suku and Asiko place their own words. */}
        {supported && !booking ? (
          <LabeledChoice<HeroAlign>
            label="Text position"
            hint={
              band
                ? "Where the words sit in their half of the band."
                : photos
                  ? "The words sit under the photos."
                  : "A button on its own always sits at the bottom, in the middle."
            }
            value={
              photos && draft.heroAlign !== "center"
                ? "left"
                : (draft.heroAlign ?? "left")
            }
            options={[
              { value: "left", label: "Left" },
              { value: "center", label: "Centre" },
              ...(photos ? [] : [{ value: "right" as const, label: "Right" }]),
            ]}
            onChange={(v) => commit((d) => ({ ...d, heroAlign: v }), 300)}
            disabled={disabled}
          />
        ) : null}

        {asiko ? (
          <LabeledChoice<"left" | "right">
            label="Photo side"
            hint="The photo sits beside your text and free times."
            value={draft.heroImageSide ?? "right"}
            options={[
              { value: "left", label: "Left" },
              { value: "right", label: "Right" },
            ]}
            onChange={(v) => commit((d) => ({ ...d, heroImageSide: v }), 300)}
            disabled={disabled}
          />
        ) : null}

        <LabeledChoice<HeroHeadingSize>
          label="Headline size"
          value={draft.heroHeadingSize ?? "lg"}
          options={[
            { value: "sm", label: "S" },
            { value: "md", label: "M" },
            { value: "lg", label: "L" },
            { value: "xl", label: "XL" },
          ]}
          onChange={(v) => commit((d) => ({ ...d, heroHeadingSize: v }), 300)}
          disabled={disabled}
        />

        {booking ? null : (
          <>
            <LabeledChoice<HeroTextSize>
              label="Subtext size"
              value={draft.heroTextSize ?? "md"}
              options={[
                { value: "sm", label: "S" },
                { value: "md", label: "M" },
                { value: "lg", label: "L" },
              ]}
              onChange={(v) => commit((d) => ({ ...d, heroTextSize: v }), 300)}
              disabled={disabled}
            />

            <LabeledChoice<HeroCtaStyle>
              label="Button style"
              hint="Outline has no fill, which sits lighter on a busy photo."
              value={
                band && draft.heroCtaStyle !== "outline"
                  ? "solid"
                  : (draft.heroCtaStyle ?? "solid")
              }
              options={[
                { value: "solid", label: "Solid" },
                ...(band
                  ? []
                  : [{ value: "arrow" as const, label: "With arrow" }]),
                { value: "outline", label: "Outline" },
              ]}
              onChange={(v) => commit((d) => ({ ...d, heroCtaStyle: v }), 300)}
              disabled={disabled}
            />
          </>
        )}
      </Panel>

      {band ? (
        <Panel title="Words" description="What is on in your shop now.">
          <LabeledInput
            label="Headline"
            value={draft.heroHeading}
            onChange={(v) => patchSlide(0, { heading: v })}
            disabled={disabled}
            fieldId="hero.heading"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          <LabeledInput
            label="Subtext"
            hint={
              band.show === "products"
                ? "Left out on a phone, so the products are in view."
                : undefined
            }
            value={draft.heroSubtext}
            onChange={(v) => patchSlide(0, { subtext: v })}
            disabled={disabled}
            fieldId="hero.subtext"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          <div className="grid grid-cols-2 gap-3">
            <LabeledInput
              label="Button label"
              value={draft.heroCtaLabel}
              placeholder="Optional"
              onChange={(v) => patchSlide(0, { ctaLabel: v })}
              disabled={disabled}
              fieldId="hero.cta"
              onFocusField={onFocusField}
              onBlurField={onBlurField}
            />
            <LabeledInput
              label="Button link"
              value={draft.heroCtaHref}
              placeholder="/shop"
              onChange={(v) => patchSlide(0, { ctaHref: v })}
              disabled={disabled}
              fieldId="hero.cta"
              onFocusField={onFocusField}
              onBlurField={onBlurField}
            />
          </div>
        </Panel>
      ) : null}

      {band ? (
        <Panel
          title="Beside the words"
          description="Products can be added to the cart right from the band."
        >
          <LabeledChoice<"products" | "photos">
            label="Show"
            value={band.show}
            options={[
              { value: "products", label: "Products" },
              { value: "photos", label: "Photos" },
            ]}
            onChange={(show) =>
              commit((d) => ({ ...d, heroBand: { ...band, show } }), 300)
            }
            disabled={disabled}
          />
          {band.show === "products" ? (
            <BandProducts
              products={band.products}
              disabled={disabled}
              onChange={(products) =>
                commit((d) => ({ ...d, heroBand: { ...band, products } }), 0)
              }
            />
          ) : null}
        </Panel>
      ) : null}

      {band?.show === "products" ? null : (
        <Panel
          title={photos ? "Photos" : slideshow ? "Slides" : "Hero image & text"}
          description={
            photos
              ? "Up to three stand side by side; more slide in. On a phone, shoppers swipe through them."
              : slideshow
                ? "One slide is a still banner. Add more and they rotate."
                : asiko
                  ? "The photo and wording. A button that leads to your services gives the free times card its link."
                  : "The photo, wording and button on the hero."
          }
        >
          <div className="space-y-2">
            {(asiko ? slides.slice(0, 1) : slides).map((slide, i) => (
              <motion.div
                key={keys[i] ?? i}
                layout
                transition={{ type: "spring", stiffness: 500, damping: 38 }}
              >
                <HeroSlideCard
                  slide={slide}
                  index={i}
                  count={asiko ? 1 : slides.length}
                  open={asiko || i === activeSlide}
                  disabled={disabled}
                  isUploading={isUploading}
                  photos={photos}
                  withProduct={photos && !band}
                  withWords={!band}
                  focus={{ onFocusField, onBlurField }}
                  onOpen={() => setDraft((d) => ({ ...d, heroActiveSlide: i }))}
                  onPatch={(changes) => patchSlide(i, changes)}
                  onMove={(dir) => moveSlide(i, dir)}
                  onRemove={() => removeSlide(i)}
                  onUpload={() => setUploadFor(i)}
                  onChooseImage={() =>
                    setLibraryFor({ slide: i, kind: "image" })
                  }
                  onChooseMobile={() =>
                    setLibraryFor({ slide: i, kind: "mobile" })
                  }
                  onClearMobile={() =>
                    patchSlide(i, { mobileSrc: "" }, 0, true)
                  }
                />
              </motion.div>
            ))}
          </div>

          {slideshow ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={disabled || slides.length >= MAX_SLIDES}
              onClick={addSlide}
            >
              <Plus className="size-4" />
              {photos ? "Add photo" : "Add slide"}
            </Button>
          ) : null}

          {slideshow && !photos && slides.length > 1 ? (
            <div className="space-y-4 border-t pt-4">
              <LabeledSwitch
                label="Rotate automatically"
                description="Off, shoppers move between slides with the arrows and dots."
                checked={draft.heroAutoplay ?? true}
                disabled={disabled}
                onCheckedChange={(v) =>
                  commit((d) => ({ ...d, heroAutoplay: v }), 300)
                }
              />
              {(draft.heroAutoplay ?? true) ? (
                <LabeledChoice<string>
                  label="Seconds per slide"
                  value={String((draft.heroIntervalMs ?? 6000) / 1000)}
                  options={[
                    { value: "4", label: "4" },
                    { value: "6", label: "6" },
                    { value: "8", label: "8" },
                    { value: "10", label: "10" },
                  ]}
                  onChange={(v) =>
                    commit(
                      (d) => ({ ...d, heroIntervalMs: Number(v) * 1000 }),
                      300,
                    )
                  }
                  disabled={disabled}
                />
              ) : null}
            </div>
          ) : null}
        </Panel>
      )}

      <MediaLibrary
        open={libraryFor != null}
        onClose={() => setLibraryFor(null)}
        onSelect={pickFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadFor != null}
        onClose={() => setUploadFor(null)}
        isSubmitting={isUploading}
        defaultFileName="homepage-hero.jpg"
        title="Upload hero image"
        description="Upload an image to use in your homepage hero."
        onUpload={async ({ file, fileName, mimeType }) => {
          const slide = uploadFor ?? 0;
          setIsUploading(true);
          try {
            const uniqueName = `${Date.now()}-${fileName}`;

            // 1) presign (Next.js API -> NestJS)
            const presignRes = await axios.post<{
              uploads: Array<{ key: string; uploadUrl: string; url: string }>;
            }>("/api/uploads/media-presign", {
              storeId: activeStoreId,
              folder: "homepage",
              files: [{ fileName: uniqueName, mimeType }],
            });

            const first = presignRes.data.uploads?.[0];
            if (!first) throw new Error("No presigned upload returned");

            // 2) PUT to S3 (browser -> S3)
            const putRes = await fetch(first.uploadUrl, {
              method: "PUT",
              body: file,
              headers: {
                "Content-Type": mimeType || "application/octet-stream",
              },
            });

            if (!putRes.ok) {
              const t = await putRes.text().catch(() => "");
              throw new Error(`S3 upload failed (${putRes.status}) ${t}`);
            }

            // 3) finalize (Next.js API -> NestJS) => creates DB row + size
            const { data: finalized } = await axios.post(
              "/api/uploads/finalize",
              {
                storeId: activeStoreId,
                key: first.key,
                url: first.url,
                fileName: uniqueName,
                mimeType,
                folder: "homepage",
                tag: "hero-image",
                altText: imageAlt(slide),
              },
            );

            setImage(
              { slide, kind: "image" },
              (finalized?.url ?? first.url) as string,
            );
          } finally {
            setIsUploading(false);
          }
        }}
      />

      {booking ? null : (
        <LabeledSwitch
          label="Show bottom strip"
          checked={draft.heroBottomStripEnabled}
          onCheckedChange={(v) =>
            commit((d) => ({ ...d, heroBottomStripEnabled: v }), 500)
          }
        />
      )}

      {!booking && draft.heroBottomStripEnabled && (
        <LabeledInput
          label="Bottom strip text"
          value={draft.heroBottomStripText}
          onChange={(v) =>
            commit((d) => ({ ...d, heroBottomStripText: v }), 800)
          }
          fieldId="hero.bottomStrip"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />
      )}
    </div>
  );
}
