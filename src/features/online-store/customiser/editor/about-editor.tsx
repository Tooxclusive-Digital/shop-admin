/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import {
  Panel,
  LabeledInput,
  useFieldFocus,
  mergeAtIndex,
} from "../helpers/helpers";
import { useAutosaveDraft } from "../context/autosave-context";
import { Button } from "@/shared/ui/button";
import axios from "axios";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";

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
  const { autosave } = useAutosaveDraft();
  const { activeStoreId } = useStoreScope();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  const aboutSections = Array.isArray(resolved?.pages?.about?.sections)
    ? (resolved.pages.about.sections as any[])
    : [];

  const base1 = aboutSections?.[1] ?? {};

  const [uploadOpen, setUploadOpen] = React.useState<null | "split1Img">(null);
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

  function autosaveHero0(overrides?: { title?: string; description?: string }) {
    autosaveAboutSections(
      mergeAtIndex(aboutSections, 0, {
        content: {
          title: overrides?.title ?? draft.aboutHero0Title,
          description: overrides?.description ?? draft.aboutHero0Description,
        },
      })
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
      </Panel>

      {/* ---------------------------------- */}
      {/* About Split (index 1)              */}
      {/* ---------------------------------- */}
      <Panel
        title="About split"
        description="Middle section with image + paragraphs."
      >
        <LabeledInput
          label="Title"
          value={draft.aboutSplit1Title}
          onChange={(v) => {
            setDraft((d) => ({ ...d, aboutSplit1Title: v }));
            autosaveSplit1({ title: v });
          }}
          fieldId="about.split1.title"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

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

        <div className="flex gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={isUploading}
            onClick={() => setUploadOpen("split1Img")}
          >
            Upload image
          </Button>
        </div>
      </Panel>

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
