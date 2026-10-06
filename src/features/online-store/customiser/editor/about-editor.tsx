/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  LabeledChoice,
  LabeledInput,
  mergeAtIndex,
  Panel,
  useFieldFocus,
} from "../helpers/helpers";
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
import { AboutFeaturesEditor } from "./about-features-editor";
import type { AboutFeature } from "./about-feature-icons";

/* -------------------------------------------------- */
/* editor                                             */
/* -------------------------------------------------- */

export function AboutEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave, flush } = useAutosaveDraft();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  const aboutSections = Array.isArray(resolved?.pages?.about?.sections)
    ? (resolved.pages.about.sections as any[])
    : [];

  const base1 = aboutSections?.[1] ?? {};

  const [uploadOpen, setUploadOpen] = React.useState<
    null | "hero0Bg" | "split1Img"
  >(null);
  const [libraryOpen, setLibraryOpen] = React.useState<
    null | "hero0Bg" | "split1Img"
  >(null);
  const [isUploading, setIsUploading] = React.useState(false);

  function autosaveAboutSections(
    nextSections: any[],
    opts?: { debounceMs?: number }
  ) {
    autosave(
      {
        pages: {
          ...resolved.pages,
          about: {
            ...resolved.pages?.about,
            sections: nextSections,
          },
        },
      },
      { debounceMs: opts?.debounceMs ?? 800 }
    );
  }

  function autosaveHero0(
    overrides?: {
      title?: string;
      description?: string;
      bgSrc?: string;
      bgAlt?: string;
    },
    opts?: { debounceMs?: number }
  ) {
    autosaveAboutSections(
      mergeAtIndex(aboutSections, 0, {
        content: {
          title: overrides?.title ?? draft.aboutHero0Title,
          description: overrides?.description ?? draft.aboutHero0Description,
        },
        background: {
          image: {
            src: overrides?.bgSrc ?? draft.aboutHero0BgSrc,
            alt: overrides?.bgAlt ?? draft.aboutHero0BgAlt,
          },
        },
      }),
      opts
    );
  }

  function autosaveSplit1(
    overrides?: {
      title?: string;
      paragraph1?: string;
      paragraph2?: string;
      paragraph3?: string;
      ctaLabel?: string;
      ctaHref?: string;
      imgSrc?: string;
      imgAlt?: string;
      variant?: "text" | "features";
      caption?: string;
      features?: AboutFeature[];
    },
    opts?: { debounceMs?: number }
  ) {
    const paragraphs = [
      overrides?.paragraph1 ?? draft.aboutSplit1Paragraph1,
      overrides?.paragraph2 ?? draft.aboutSplit1Paragraph2,
      overrides?.paragraph3 ?? draft.aboutSplit1Paragraph3,
    ].filter((x) => x?.trim().length > 0);

    autosaveAboutSections(
      mergeAtIndex(aboutSections, 1, {
        content: {
          title: overrides?.title ?? draft.aboutSplit1Title,
          paragraphs,
          cta: {
            label: overrides?.ctaLabel ?? draft.aboutSplit1CtaLabel,
            href: overrides?.ctaHref ?? draft.aboutSplit1CtaHref,
          },
          // Sent on every save, like the fields above: the sections are
          // rebuilt from the draft each time, so leaving these out would
          // let an edit to the title drop them.
          caption: overrides?.caption ?? draft.aboutSplit1Caption ?? "",
          features: overrides?.features ?? draft.aboutSplit1Features ?? [],
        },
        layout: {
          variant: overrides?.variant ?? draft.aboutSplit1Variant ?? "text",
        },
        image: {
          src: overrides?.imgSrc ?? draft.aboutSplit1ImgSrc ?? base1?.image?.src,
          alt: overrides?.imgAlt ?? draft.aboutSplit1ImgAlt ?? base1?.image?.alt,
        },
      }),
      opts
    );
  }

  async function uploadAndGetUrl(
    file: File,
    fileName: string,
    mimeType?: string
  ) {
    const uniqueName = `${Date.now()}-${fileName}`;

    const presignRes = await axios.post<{
      uploads: Array<{ key: string; uploadUrl: string; url: string }>;
    }>("/api/uploads/media-presign", {
      storeId: activeStoreId,
      folder: "about",
      files: [{ fileName: uniqueName, mimeType }],
    });

    const first = presignRes.data.uploads?.[0];
    if (!first) throw new Error("No presigned upload returned");

    const putRes = await fetch(first.uploadUrl, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": mimeType || "application/octet-stream" },
    });

    if (!putRes.ok) {
      const t = await putRes.text().catch(() => "");
      throw new Error(`S3 upload failed (${putRes.status}) ${t}`);
    }

    const { data: finalized } = await axios.post("/api/uploads/finalize", {
      storeId: activeStoreId,
      key: first.key,
      url: first.url,
      fileName: uniqueName,
      mimeType,
      folder: "about",
      tag: "about-image",
      altText: "About page image",
    });

    return (finalized?.url ?? first.url) as string;
  }

  const pickHero0BgFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({
      ...d,
      aboutHero0BgSrc: url,
      aboutHero0BgAlt: "About hero background",
    }));
    autosaveHero0(
      { bgSrc: url, bgAlt: "About hero background" },
      { debounceMs: 0 }
    );
    flush({ toastOnSuccess: true });
  };

  const pickSplit1ImgFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({
      ...d,
      aboutSplit1ImgSrc: url,
      aboutSplit1ImgAlt: "About section image",
    }));
    autosaveSplit1(
      { imgSrc: url, imgAlt: "About section image" },
      { debounceMs: 0 }
    );
    flush({ toastOnSuccess: true });
  };

  return (
    <div className="space-y-10">
      {/* ---------------------------------- */}
      {/* About Hero (index 0)               */}
      {/* ---------------------------------- */}
      <Panel title="About hero" description="Top section on the About page.">
        <LabeledInput
          label="Title"
          value={draft.aboutHero0Title}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutHero0Title: v }));
            autosaveHero0({ title: v });
          }}
          fieldId="about.hero0.title"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledInput
          label="Description"
          value={draft.aboutHero0Description}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutHero0Description: v }));
            autosaveHero0({ description: v });
          }}
          fieldId="about.hero0.description"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        {/* Preview */}
        {draft.aboutHero0BgSrc ? (
          <div className="relative mb-3 h-40 w-full overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.aboutHero0BgSrc}
              alt={draft.aboutHero0BgAlt || "About hero background"}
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
            disabled={isUploading}
            onClick={() => setUploadOpen("hero0Bg")}
          >
            Upload background image
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => setLibraryOpen("hero0Bg")}
          >
            Choose from library
          </Button>
        </div>
      </Panel>

      {/* ---------------------------------- */}
      {/* About Split (index 1)              */}
      {/* ---------------------------------- */}
      <Panel
        title="About split"
        description="Middle section: an image beside paragraphs, or beside icon features."
      >
        <LabeledChoice<"text" | "features">
          label="Style"
          hint={
            draft.aboutSplit1Variant === "features"
              ? "A tall image with a caption, and short lines with icons beside it."
              : undefined
          }
          value={draft.aboutSplit1Variant ?? "text"}
          options={[
            { value: "text", label: "Text" },
            { value: "features", label: "Features" },
          ]}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutSplit1Variant: v }));
            autosaveSplit1({ variant: v }, { debounceMs: 0 });
          }}
        />

        <LabeledInput
          label={
            draft.aboutSplit1Variant === "features"
              ? "Title (optional)"
              : "Title"
          }
          value={draft.aboutSplit1Title}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutSplit1Title: v }));
            autosaveSplit1({ title: v });
          }}
          fieldId="about.split1.title"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        {draft.aboutSplit1Variant === "features" ? (
          <>
            <LabeledInput
              label="Caption on the image"
              hint="Optional. Large text over the bottom of the photo."
              value={draft.aboutSplit1Caption ?? ""}
              onChange={(v) => {
                setDraft((d) => ({ ...d, aboutSplit1Caption: v }));
                autosaveSplit1({ caption: v });
              }}
            />
            <AboutFeaturesEditor
              features={draft.aboutSplit1Features ?? []}
              onChange={(next) => {
                setDraft((d) => ({ ...d, aboutSplit1Features: next }));
                autosaveSplit1({ features: next });
              }}
            />
          </>
        ) : (
          <>
          <LabeledInput
            label="Paragraph 1"
            value={draft.aboutSplit1Paragraph1}
            onChange={(v) => {
              setDraft((d) => ({ ...d, aboutSplit1Paragraph1: v }));
              autosaveSplit1({ paragraph1: v });
            }}
            fieldId="about.split1.paragraphs"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          <LabeledInput
            label="Paragraph 2"
            value={draft.aboutSplit1Paragraph2}
            onChange={(v) => {
              setDraft((d) => ({ ...d, aboutSplit1Paragraph2: v }));
              autosaveSplit1({ paragraph2: v });
            }}
            fieldId="about.split1.paragraphs"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          <LabeledInput
            label="Paragraph 3"
            value={draft.aboutSplit1Paragraph3}
            onChange={(v) => {
              setDraft((d) => ({ ...d, aboutSplit1Paragraph3: v }));
              autosaveSplit1({ paragraph3: v });
            }}
            fieldId="about.split1.paragraphs"
            onFocusField={onFocusField}
            onBlurField={onBlurField}
          />
          </>
        )}

        <LabeledInput
          label="CTA label"
          value={draft.aboutSplit1CtaLabel}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutSplit1CtaLabel: v }));
            autosaveSplit1({ ctaLabel: v });
          }}
          fieldId="about.split1.cta"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />
        <LabeledInput
          label="CTA link"
          value={draft.aboutSplit1CtaHref}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutSplit1CtaHref: v }));
            autosaveSplit1({ ctaHref: v });
          }}
          fieldId="about.split1.cta"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        {/* Preview */}
        {draft.aboutSplit1ImgSrc ? (
          <div className="relative mb-3 h-40 w-full overflow-hidden rounded-lg border bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.aboutSplit1ImgSrc}
              alt={draft.aboutSplit1ImgAlt || "About section image"}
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
            disabled={isUploading}
            onClick={() => setUploadOpen("split1Img")}
          >
            Upload image
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => setLibraryOpen("split1Img")}
          >
            Choose from library
          </Button>
        </div>
      </Panel>

      <MediaLibrary
        open={libraryOpen === "hero0Bg"}
        onClose={() => setLibraryOpen(null)}
        onSelect={pickHero0BgFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <MediaLibrary
        open={libraryOpen === "split1Img"}
        onClose={() => setLibraryOpen(null)}
        onSelect={pickSplit1ImgFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      {/* ---------------------------------- */}
      {/* Upload modal (hero background)     */}
      {/* ---------------------------------- */}
      <UploadImageModal
        open={uploadOpen === "hero0Bg"}
        onClose={() => setUploadOpen(null)}
        isSubmitting={isUploading}
        defaultFileName="about-hero.jpg"
        title="Upload About hero background"
        description="Upload the background image used behind the About hero."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const url = await uploadAndGetUrl(file, fileName, mimeType);
            setDraft((d) => ({
              ...d,
              aboutHero0BgSrc: url,
              aboutHero0BgAlt: "About hero background",
            }));
            autosaveHero0(
              { bgSrc: url, bgAlt: "About hero background" },
              { debounceMs: 0 }
            );
          } finally {
            setIsUploading(false);
          }
        }}
      />

      {/* ---------------------------------- */}
      {/* Upload modal (split image only)    */}
      {/* ---------------------------------- */}
      <UploadImageModal
        open={uploadOpen === "split1Img"}
        onClose={() => setUploadOpen(null)}
        isSubmitting={isUploading}
        defaultFileName="about-split.jpg"
        title="Upload About split image"
        description="Upload the image used in the About split section."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const url = await uploadAndGetUrl(file, fileName, mimeType);
            setDraft((d) => ({
              ...d,
              aboutSplit1ImgSrc: url,
              aboutSplit1ImgAlt: "About section image",
            }));
            autosaveSplit1(
              { imgSrc: url, imgAlt: "About section image" },
              { debounceMs: 0 }
            );
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </div>
  );
}
