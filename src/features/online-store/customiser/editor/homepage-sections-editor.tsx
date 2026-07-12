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
import { Button } from "@/shared/ui/button";
import axios from "axios";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { HomepageSectionBoard } from "./homepage-section-board";

/**
 * Categories shown on the storefront come from the store's real catalog —
 * fetched programmatically by the client (see `listStorefrontCategories`),
 * not from this section's config. The `categories` field on the config type
 * is dead weight the live storefront never reads. So this editor only
 * exposes title/subtitle (the two fields that are actually respected).
 *
 * "Demo images" below are preview-only filler for merchants who don't have
 * real categories yet, so the customiser preview doesn't look empty — they
 * are never saved to the store's config and never reach the live site.
 */
function TopCategoriesEditor({
  sections,
  draftOverride,
  onDraftChange,
  demoImages,
  onDemoImagesChange,
  autosaveSections,
}: {
  sections: any[];
  draftOverride?: { title?: string; subtitle?: string };
  onDraftChange: (patch: { title?: string; subtitle?: string }) => void;
  demoImages: (string | null)[];
  onDemoImagesChange: (next: (string | null)[]) => void;
  autosaveSections: (next: any[], opts?: { debounceMs?: number }) => void;
}) {
  const { activeStoreId } = useStoreScope();
  const idx = findSectionIndex(sections, "topCategories");
  const base = idx >= 0 ? sections[idx] : null;

  const title = draftOverride?.title ?? base?.title ?? "";
  const subtitle = draftOverride?.subtitle ?? base?.subtitle ?? "";
  const [uploadSlot, setUploadSlot] = React.useState<number | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);

  if (idx < 0) return null;

  function saveWith(overrides: { title?: string; subtitle?: string }) {
    const next = mergeAtIndex(sections, idx, {
      title: overrides.title ?? title,
      subtitle: overrides.subtitle ?? subtitle,
    });
    autosaveSections(next);
  }

  function setDemoImage(i: number, url: string | null) {
    const next = [...demoImages];
    next[i] = url;
    onDemoImagesChange(next);
  }

  return (
    <Panel
      title="Shop by category"
      description="Your real categories show automatically on the storefront — this just controls the heading."
    >
      <LabeledInput
        label="Title"
        value={title}
        onChange={(v) => {
          onDraftChange({ title: v });
          saveWith({ title: v });
        }}
      />
      <LabeledInput
        label="Subtitle"
        value={subtitle}
        onChange={(v) => {
          onDraftChange({ subtitle: v });
          saveWith({ subtitle: v });
        }}
      />

      <div className="space-y-2 pt-4">
        <div className="text-xs font-medium">Preview images (optional)</div>
        <div className="text-[11px] text-muted-foreground">
          You don&apos;t have categories yet — upload sample images just to
          see how this section will look. These aren&apos;t saved to your
          store; once you add real categories, they&apos;ll take over here
          automatically.
        </div>

        <div className="grid grid-cols-3 gap-2 pt-1 sm:grid-cols-5">
          {demoImages.map((src, i) => (
            <div key={i} className="space-y-1">
              {src ? (
                <div className="relative h-16 w-full overflow-hidden rounded-md border bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`Demo category ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-16 w-full items-center justify-center rounded-md border border-dashed bg-muted/30 text-[10px] text-muted-foreground">
                  Empty
                </div>
              )}

              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-6 w-full px-1 text-[10px]"
                disabled={isUploading}
                onClick={() => setUploadSlot(i)}
              >
                {src ? "Replace" : "Upload"}
              </Button>
            </div>
          ))}
        </div>
      </div>

      <UploadImageModal
        open={uploadSlot !== null}
        onClose={() => setUploadSlot(null)}
        isSubmitting={isUploading}
        defaultFileName="category-demo.jpg"
        title="Upload demo image"
        description="Used only in this preview — not saved to your store."
        onUpload={async ({ file, fileName, mimeType }) => {
          if (uploadSlot === null) return;
          setIsUploading(true);
          try {
            const uniqueName = `${Date.now()}-${fileName}`;

            const presignRes = await axios.post<{
              uploads: Array<{ key: string; uploadUrl: string; url: string }>;
            }>("/api/uploads/media-presign", {
              storeId: activeStoreId,
              folder: "homepage-preview",
              files: [{ fileName: uniqueName, mimeType }],
            });

            const first = presignRes.data.uploads?.[0];
            if (!first) throw new Error("No presigned upload returned");

            const putRes = await fetch(first.uploadUrl, {
              method: "PUT",
              body: file,
              headers: {
                "Content-Type": mimeType || "application/octet-stream",
              },
            });
            if (!putRes.ok) throw new Error("Upload failed");

            // Preview-only asset: use the direct upload URL, skip the
            // "finalize" step (no DB row) since this never becomes part of
            // the store's real config.
            setDemoImage(uploadSlot, first.url);
          } finally {
            setIsUploading(false);
            setUploadSlot(null);
          }
        }}
      />
    </Panel>
  );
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

  const sections: any[] = Array.isArray(resolved?.pages?.home?.sections)
    ? (resolved.pages.home.sections as any[])
    : [];

  const demoImages = draft.topCategoriesDemoImages ?? [null, null, null, null, null];
  const sectionsDraft = draft.homeSectionsDraft ?? {};

  function autosaveSections(next: any[], opts?: { debounceMs?: number }) {
    autosave(
      { pages: { home: { sections: next } } },
      { debounceMs: opts?.debounceMs ?? 800 },
    );
  }

  function patchSectionDraft(type: string, patch: Record<string, unknown>) {
    setDraft((d) => ({
      ...d,
      homeSectionsDraft: {
        ...d.homeSectionsDraft,
        [type]: { ...d.homeSectionsDraft?.[type], ...patch },
      },
    }));
  }

  if (!sections.length) return null;

  return (
    <div className="space-y-10">
      <TopCategoriesEditor
        sections={sections}
        draftOverride={sectionsDraft.topCategories}
        onDraftChange={(patch) => patchSectionDraft("topCategories", patch)}
        demoImages={demoImages}
        onDemoImagesChange={(next) =>
          setDraft((d) => ({ ...d, topCategoriesDemoImages: next }))
        }
        autosaveSections={autosaveSections}
      />
      <HomepageSectionBoard
        sections={sections}
        draftBySections={sectionsDraft}
        onDraftChange={(kind, patch) => patchSectionDraft(kind, patch)}
        autosaveSections={autosaveSections}
      />
    </div>
  );
}
