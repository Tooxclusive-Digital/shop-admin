/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import { DraftState } from "../types/customiser.type";
import {
  LabeledChoice,
  LabeledInput,
  LabeledSwitch,
  Panel,
  useFieldFocus,
} from "../helpers/helpers";
import type {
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

export function HomepageEditor({
  draft,
  setDraft,
}: {
  // Kept on the interface so every editor in EditorPanel takes the same
  // props, even though hero settings don't currently read it.
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave, flush } = useAutosaveDraft();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [mobileLibraryOpen, setMobileLibraryOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);


  /**
   * Build the FULL hero payload every time so partial updates don't wipe other fields
   * (important if backend "replaces" hero instead of deep-merging).
   */
  const buildHeroPayload = React.useCallback(
    (
      overrides?: Partial<{
        enabled: boolean;
        content: {
          heading: string;
          description: string;
          cta: { label: string; href: string };
        };
        image: Partial<{
          src: string;
          alt: string;
          mobileSrc: string;
          mobileAlt: string;
        }>;
        bottomStrip: { enabled: boolean; text: string };
        layout: Partial<{
          headingSize: HeroHeadingSize;
          textSize: HeroTextSize;
          ctaStyle: HeroCtaStyle;
        }>;
      }>,
    ) => {
      const basePayload = {
        enabled: draft.heroEnabled,
        content: {
          heading: draft.heroHeading,
          description: draft.heroSubtext,
          cta: {
            label: draft.heroCtaLabel,
            href: draft.heroCtaHref,
          },
        },
        image: {
          src: draft.heroImageSrc,
          alt: draft.heroImageAlt,
          mobileSrc: draft.heroImageMobileSrc ?? "",
          mobileAlt: draft.heroImageMobileAlt ?? "",
        },
        bottomStrip: {
          enabled: draft.heroBottomStripEnabled,
          text: draft.heroBottomStripText,
        },
        // Only the keys the merchant has set; the backend deep-merges, so
        // the theme's own layout (align, height) is kept.
        layout: {
          headingSize: draft.heroHeadingSize,
          textSize: draft.heroTextSize,
          ctaStyle: draft.heroCtaStyle,
        },
      };

      // shallow merge top-level + deep merge for known nested nodes
      return {
        ...basePayload,
        ...overrides,
        content: {
          ...basePayload.content,
          ...(overrides?.content ?? {}),
          cta: {
            ...basePayload.content.cta,
            ...(overrides?.content?.cta ?? {}),
          },
        },
        image: {
          ...basePayload.image,
          ...(overrides?.image ?? {}),
        },
        bottomStrip: {
          ...basePayload.bottomStrip,
          ...(overrides?.bottomStrip ?? {}),
        },
        layout: {
          ...basePayload.layout,
          ...(overrides?.layout ?? {}),
        },
      };
    },
    [
      draft.heroEnabled,
      draft.heroHeading,
      draft.heroSubtext,
      draft.heroCtaLabel,
      draft.heroCtaHref,
      draft.heroImageSrc,
      draft.heroImageAlt,
      draft.heroImageMobileSrc,
      draft.heroImageMobileAlt,
      draft.heroBottomStripEnabled,
      draft.heroBottomStripText,
      draft.heroHeadingSize,
      draft.heroTextSize,
      draft.heroCtaStyle,
    ],
  );

  const autosaveHero = React.useCallback(
    (
      opts?: { debounceMs?: number },
      overrides?: Parameters<typeof buildHeroPayload>[0],
    ) => {
      autosave(
        {
          pages: {
            home: {
              hero: buildHeroPayload(overrides),
            },
          },
        },
        { debounceMs: opts?.debounceMs ?? 500 },
      );
    },
    [autosave, buildHeroPayload],
  );

  const pickHeroImageFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({ ...d, heroImageSrc: url, heroImageAlt: "Homepage hero image" }));
    autosaveHero(
      { debounceMs: 0 },
      { image: { src: url, alt: "Homepage hero image" } },
    );
    flush({ toastOnSuccess: true });
  };

  const pickMobileHeroImageFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({
      ...d,
      heroImageMobileSrc: url,
      heroImageMobileAlt: "Homepage hero image (mobile)",
    }));
    autosaveHero(
      { debounceMs: 0 },
      {
        image: {
          mobileSrc: url,
          mobileAlt: "Homepage hero image (mobile)",
        },
      },
    );
    flush({ toastOnSuccess: true });
  };

  const clearMobileHeroImage = () => {
    setDraft((d) => ({ ...d, heroImageMobileSrc: "", heroImageMobileAlt: "" }));
    autosaveHero(
      { debounceMs: 0 },
      { image: { mobileSrc: "", mobileAlt: "" } },
    );
    flush({ toastOnSuccess: true });
  };

  return (
    <div className="space-y-10">
      {/* TEXT + ENABLE */}
      <Panel
        title="Homepage hero"
        description="The big banner your visitors see first."
      >
        <LabeledSwitch
          label="Show hero section"
          checked={draft.heroEnabled}
          onCheckedChange={(v) => {
            setDraft((d) => ({ ...d, heroEnabled: v }));
            // ensure full hero is saved (override enabled with new value)
            autosaveHero({ debounceMs: 500 }, { enabled: v });
          }}
        />

        <LabeledInput
          label="Headline"
          value={draft.heroHeading}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroHeading: v }));
            autosaveHero(
              { debounceMs: 800 },
              { content: { heading: v } as any },
            );
          }}
          disabled={!draft.heroEnabled}
          fieldId="hero.heading"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledInput
          label="Subtext"
          value={draft.heroSubtext}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroSubtext: v }));
            autosaveHero(
              { debounceMs: 800 },
              { content: { description: v } as any },
            );
          }}
          disabled={!draft.heroEnabled}
          fieldId="hero.subtext"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledChoice<HeroHeadingSize>
          label="Headline size"
          value={draft.heroHeadingSize ?? "lg"}
          options={[
            { value: "sm", label: "S" },
            { value: "md", label: "M" },
            { value: "lg", label: "L" },
            { value: "xl", label: "XL" },
          ]}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroHeadingSize: v }));
            autosaveHero({ debounceMs: 300 }, { layout: { headingSize: v } });
          }}
          disabled={!draft.heroEnabled}
        />

        <LabeledChoice<HeroTextSize>
          label="Subtext size"
          value={draft.heroTextSize ?? "md"}
          options={[
            { value: "sm", label: "S" },
            { value: "md", label: "M" },
            { value: "lg", label: "L" },
          ]}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroTextSize: v }));
            autosaveHero({ debounceMs: 300 }, { layout: { textSize: v } });
          }}
          disabled={!draft.heroEnabled}
        />
      </Panel>

      {/* IMAGE */}
      <Panel
        title="Hero image"
        description="Upload or paste the image used in the hero."
      >
        {/* Preview */}
        {draft.heroImageSrc ? (
          <div className="relative mb-3 h-40 w-full overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.heroImageSrc}
              alt={draft.heroImageAlt || "Hero image"}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="mb-3 h-40 w-full rounded-lg border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground">
            No image selected
          </div>
        )}

        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={!draft.heroEnabled || isUploading}
            onClick={() => setUploadOpen(true)}
          >
            Upload image
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={!draft.heroEnabled || isUploading}
            onClick={() => setLibraryOpen(true)}
          >
            Choose from library
          </Button>

        </div>
      </Panel>

      {/* MOBILE IMAGE (optional) */}
      <Panel
        title="Mobile image"
        description="Shown instead of the image above on phone screens. Leave unset to reuse the same image everywhere."
      >
        {draft.heroImageMobileSrc ? (
          <div className="relative mb-3 h-40 w-32 overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.heroImageMobileSrc}
              alt={draft.heroImageMobileAlt || "Mobile hero image"}
              className="h-full w-full object-cover"
            />
          </div>
        ) : (
          <div className="mb-3 h-40 w-32 rounded-lg border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground text-center px-2">
            Using desktop image
          </div>
        )}

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={!draft.heroEnabled || isUploading}
            onClick={() => setMobileLibraryOpen(true)}
          >
            Choose from library
          </Button>

          {draft.heroImageMobileSrc && (
            <Button
              type="button"
              variant="ghost"
              disabled={!draft.heroEnabled || isUploading}
              onClick={clearMobileHeroImage}
            >
              Remove
            </Button>
          )}
        </div>
      </Panel>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={pickHeroImageFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <MediaLibrary
        open={mobileLibraryOpen}
        onClose={() => setMobileLibraryOpen(false)}
        onSelect={pickMobileHeroImageFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        isSubmitting={isUploading}
        defaultFileName="homepage-hero.jpg"
        title="Upload hero image"
        description="Upload an image to use in your homepage hero."
        onUpload={async ({ file, fileName, mimeType }) => {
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
                altText: "Homepage hero image",
              },
            );

            const url = (finalized?.url ?? first.url) as string;
            const alt = "Homepage hero image";

            setDraft((d) => ({
              ...d,
              heroImageSrc: url,
              heroImageAlt: alt,
            }));

            // save FULL hero, overriding image with new values
            autosaveHero({ debounceMs: 0 }, { image: { src: url, alt } });
            flush({ toastOnSuccess: true });
          } finally {
            setIsUploading(false);
          }
        }}
      />

      <Panel
        title="Hero CTA"
        description="Button text and link shown on the hero."
      >
        <LabeledInput
          label="CTA label"
          value={draft.heroCtaLabel}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroCtaLabel: v }));
            autosaveHero(
              { debounceMs: 800 },
              { content: { cta: { label: v } } as any },
            );
          }}
          disabled={!draft.heroEnabled}
          fieldId="hero.cta"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledInput
          label="CTA link"
          value={draft.heroCtaHref}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroCtaHref: v }));
            autosaveHero(
              { debounceMs: 800 },
              { content: { cta: { href: v } } as any },
            );
          }}
          disabled={!draft.heroEnabled}
          fieldId="hero.cta"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledChoice<HeroCtaStyle>
          label="Button style"
          hint="Outline has no fill, which sits lighter on a busy photo."
          value={draft.heroCtaStyle ?? "solid"}
          options={[
            { value: "solid", label: "Solid" },
            { value: "arrow", label: "With arrow" },
            { value: "outline", label: "Outline" },
          ]}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroCtaStyle: v }));
            autosaveHero({ debounceMs: 300 }, { layout: { ctaStyle: v } });
          }}
          disabled={!draft.heroEnabled}
        />
      </Panel>

      <LabeledSwitch
        label="Show bottom strip"
        checked={draft.heroBottomStripEnabled}
        onCheckedChange={(v) => {
          setDraft((d) => ({ ...d, heroBottomStripEnabled: v }));
          autosaveHero(
            { debounceMs: 500 },
            { bottomStrip: { enabled: v } as any },
          );
        }}
      />

      {draft.heroBottomStripEnabled && (
        <LabeledInput
          label="Bottom strip text"
          value={draft.heroBottomStripText}
          onChange={(v) => {
            setDraft((d) => ({ ...d, heroBottomStripText: v }));
            autosaveHero(
              { debounceMs: 800 },
              { bottomStrip: { text: v } as any },
            );
          }}
          fieldId="hero.bottomStrip"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />
      )}

    </div>
  );
}
