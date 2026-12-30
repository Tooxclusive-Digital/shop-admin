/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import axios from "axios";
import { Button } from "@/shared/ui/button";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { useAutosaveDraft } from "../context/autosave-context";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useSession } from "next-auth/react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { LabeledInput, Panel, useFieldFocus } from "../helpers/helpers";

function ImagePreview({
  src,
  alt,
  size = "md",
}: {
  src?: string | null;
  alt?: string | null;
  size?: "sm" | "md";
}) {
  const h = size === "sm" ? "h-16" : "h-40";

  if (!src) {
    return (
      <div
        className={`mb-3 ${h} w-full rounded-lg border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground`}
      >
        No image selected
      </div>
    );
  }

  return (
    <div
      className={`relative mb-3 ${h} w-full overflow-hidden rounded-lg border bg-muted`}
    >
      <AppImage
        fill
        sizes="400px"
        src={src}
        alt={alt || "Preview image"}
        className="object-contain"
      />
    </div>
  );
}

type GeneratedFavicons = {
  ico?: string | null;
  png?: string | null;
  svg?: string | null;
  appleTouch?: string | null;
};

export function SeoEditor({
  resolved,
  draft,
  setDraft,
}: {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
}) {
  const { autosave } = useAutosaveDraft();
  const { data: session } = useSession();
  const [libraryOpen, setLibraryOpen] = React.useState(false);

  const pickIconFromLibrary = async (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setIsUploading(true);
    try {
      const fav = await generateFavicons(url);
      setDraft((d) => ({
        ...d,
        seoFaviconIco: fav.ico ?? d.seoFaviconIco,
        seoFaviconPng: fav.png ?? d.seoFaviconPng,
        seoFaviconSvg: fav.svg ?? d.seoFaviconSvg,
        seoFaviconAppleTouch: fav.appleTouch ?? d.seoFaviconAppleTouch,
      }));
      autosaveSeo({
        favicon: {
          ico: fav.ico ?? draft.seoFaviconIco,
          png: fav.png ?? draft.seoFaviconPng,
          svg: fav.svg ?? draft.seoFaviconSvg,
          appleTouch: fav.appleTouch ?? draft.seoFaviconAppleTouch,
        },
      });
    } finally {
      setIsUploading(false);
    }
  };
  const { activeStoreId } = useStoreScope();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);

  const baseFaviconIco = (resolved as any)?.seo?.favicon?.ico ?? "";
  const baseFaviconPng = (resolved as any)?.seo?.favicon?.png ?? "";
  const baseFaviconSvg = (resolved as any)?.seo?.favicon?.svg ?? "";
  const baseFaviconApple = (resolved as any)?.seo?.favicon?.appleTouch ?? "";

  const [uploadOpen, setUploadOpen] = React.useState<null | "siteIcon">(null);
  const [isUploading, setIsUploading] = React.useState(false);

  async function uploadAndGetUrl(
    file: File,
    fileName: string,
    mimeType?: string,
  ) {
    const uniqueName = `${Date.now()}-${fileName}`;

    const presignRes = await axios.post<{
      uploads: Array<{ key: string; uploadUrl: string; url: string }>;
    }>("/api/uploads/media-presign", {
      storeId: activeStoreId,
      folder: "seo",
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
      folder: "seo",
      tag: "seo-asset",
      altText: "SEO asset",
    });

    return (finalized?.url ?? first.url) as string;
  }

  async function generateFavicons(
    sourceUrl: string,
  ): Promise<GeneratedFavicons> {
    const { data } = await axios.post("/api/seo/generate-favicons", {
      storeId: activeStoreId,
      sourceUrl,
    });

    return (data?.favicon ?? {}) as GeneratedFavicons;
  }

  const previewFaviconPng = draft.seoFaviconPng || baseFaviconPng;

  function autosaveSeo(overrides?: {
    title?: string;
    description?: string;
    favicon?: Partial<GeneratedFavicons>;
  }) {
    autosave(
      {
        seo: {
          ...(resolved as any)?.seo,
          title: overrides?.title ?? draft.seoTitle,
          description: overrides?.description ?? draft.seoDescription,
          favicon: {
            ico:
              overrides?.favicon?.ico ??
              (draft.seoFaviconIco || baseFaviconIco),
            png:
              overrides?.favicon?.png ??
              (draft.seoFaviconPng || baseFaviconPng),
            svg:
              overrides?.favicon?.svg ??
              (draft.seoFaviconSvg || baseFaviconSvg),
            appleTouch:
              overrides?.favicon?.appleTouch ??
              (draft.seoFaviconAppleTouch || baseFaviconApple),
          },
        },
      },
      { debounceMs: 800 },
    );
  }

  return (
    <Panel>
      <LabeledInput
        label="Name on Google"
        hint="Your shop’s name, and a word or two on what you sell."
        value={draft.seoTitle}
        onChange={(v) => {
          setDraft((d) => ({ ...d, seoTitle: v }));
          autosaveSeo({ title: v });
        }}
        fieldId="seo.title"
        onFocusField={onFocusField}
        onBlurField={onBlurField}
      />

      <LabeledInput
        label="What you sell, in a sentence"
        value={draft.seoDescription}
        onChange={(v) => {
          setDraft((d) => ({ ...d, seoDescription: v }));
          autosaveSeo({ description: v });
        }}
        fieldId="seo.description"
        onFocusField={onFocusField}
        onBlurField={onBlurField}
      />

      {/* -------- Site Icon -------- */}
      <div className="pt-5 space-y-2">
        <div className="text-sm font-semibold">
          Small picture beside your name
        </div>

        <ImagePreview
          src={previewFaviconPng}
          alt="Site icon preview"
          size="sm"
        />

        <Button
          type="button"
          variant="secondary"
          disabled={isUploading}
          onClick={() => setUploadOpen("siteIcon")}
        >
          Upload picture
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="ml-2"
          disabled={isUploading}
          onClick={() => setLibraryOpen(true)}
        >
          Choose from library
        </Button>

        <MediaLibrary
          open={libraryOpen}
          onClose={() => setLibraryOpen(false)}
          onSelect={pickIconFromLibrary}
          companyId={session?.user?.companyId ?? ""}
          accept="images"
          session={session}
        />

        <div className="text-xs text-muted-foreground">
          Shows in browser tabs too. A square picture works best.
        </div>
      </div>

      {/* -------- Upload: Site Icon -------- */}
      <UploadImageModal
        open={uploadOpen === "siteIcon"}
        onClose={() => setUploadOpen(null)}
        isSubmitting={isUploading}
        defaultFileName="site-icon.png"
        title="Upload picture"
        description="A square PNG or JPG. It shows beside your name on Google and in browser tabs."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const sourceUrl = await uploadAndGetUrl(file, fileName, mimeType);

            const fav = await generateFavicons(sourceUrl);

            setDraft((d) => ({
              ...d,
              seoFaviconIco: fav.ico ?? d.seoFaviconIco,
              seoFaviconPng: fav.png ?? d.seoFaviconPng,
              seoFaviconSvg: fav.svg ?? d.seoFaviconSvg,
              seoFaviconAppleTouch: fav.appleTouch ?? d.seoFaviconAppleTouch,
            }));
            autosaveSeo({
              favicon: {
                ico: fav.ico ?? draft.seoFaviconIco,
                png: fav.png ?? draft.seoFaviconPng,
                svg: fav.svg ?? draft.seoFaviconSvg,
                appleTouch: fav.appleTouch ?? draft.seoFaviconAppleTouch,
              },
            });
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </Panel>
  );
}
