"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { LabeledInput, Panel, useFieldFocus } from "../helpers/helpers";
import { useAutosaveDraft } from "../context/autosave-context";
import { Button } from "@/shared/ui/button";
import { TiptapSimple } from "@/shared/ui/tiptap-simple";
import axios from "axios";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { useSession } from "next-auth/react";

export function ServicesEditor({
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

  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);

  function autosaveHero0(
    overrides?: {
      title?: string;
      description?: string;
      bgSrc?: string;
      bgAlt?: string;
    },
    opts?: { debounceMs?: number }
  ) {
    const prevSections = resolved?.pages?.services?.sections ?? [];
    const nextSections = [...prevSections];
    const prev = nextSections[0] ?? {};

    nextSections[0] = {
      ...prev,
      content: {
        ...(prev as any)?.content,
        title: overrides?.title ?? draft.servicesHero0Title,
        description: overrides?.description ?? draft.servicesHero0Description,
      },
      background: {
        ...(prev as any)?.background,
        image: {
          src: overrides?.bgSrc ?? draft.servicesHero0BgSrc,
          alt: overrides?.bgAlt ?? draft.servicesHero0BgAlt,
        },
      },
    };

    autosave(
      {
        pages: {
          ...resolved.pages,
          services: {
            ...resolved.pages?.services,
            sections: nextSections,
          },
        },
      },
      { debounceMs: opts?.debounceMs ?? 800 }
    );
  }

  /**
   * Booking terms live alongside the page's sections at
   * pages.services.bookingTerms, not inside the sections array — they're
   * page-level content shown by the storefront's terms modal and its
   * /pages/booking-tos page, not a rendered section of the services page.
   */
  function autosaveBookingTerms(html: string, opts?: { debounceMs?: number }) {
    autosave(
      {
        pages: {
          ...resolved.pages,
          services: {
            ...resolved.pages?.services,
            bookingTerms: {
              ...(resolved.pages?.services as any)?.bookingTerms,
              html,
            },
          },
        },
      },
      { debounceMs: opts?.debounceMs ?? 1200 }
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
      folder: "services",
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
      folder: "services",
      tag: "services-image",
      altText: "Services page image",
    });

    return (finalized?.url ?? first.url) as string;
  }

  const pickHero0BgFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({
      ...d,
      servicesHero0BgSrc: url,
      servicesHero0BgAlt: "Services hero background",
    }));
    autosaveHero0(
      { bgSrc: url, bgAlt: "Services hero background" },
      { debounceMs: 0 }
    );
    flush({ toastOnSuccess: true });
  };

  return (
    <div className="space-y-10">
      {/* ---------------------------------- */}
      {/* Services Hero (index 0)            */}
      {/* ---------------------------------- */}
      <Panel
        title="Services hero"
        description="Top section on the Services & Pricing page."
      >
        <LabeledInput
          label="Title"
          value={draft.servicesHero0Title}
          onChange={(v) => {
            setDraft((d) => ({ ...d, servicesHero0Title: v }));
            autosaveHero0({ title: v });
          }}
          fieldId="services.hero0.title"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledInput
          label="Description"
          value={draft.servicesHero0Description}
          onChange={(v) => {
            setDraft((d) => ({ ...d, servicesHero0Description: v }));
            autosaveHero0({ description: v });
          }}
          fieldId="services.hero0.description"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        {/* Preview */}
        {draft.servicesHero0BgSrc ? (
          <div className="relative mb-3 h-40 w-full overflow-hidden rounded-lg border bg-muted">
            <AppImage
              fill
              sizes="400px"
              src={draft.servicesHero0BgSrc}
              alt={draft.servicesHero0BgAlt || "Services hero background"}
              className="object-cover"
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
            onClick={() => setUploadOpen(true)}
          >
            Upload background image
          </Button>

          <Button
            type="button"
            variant="outline"
            disabled={isUploading}
            onClick={() => setLibraryOpen(true)}
          >
            Choose from library
          </Button>
        </div>
      </Panel>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={pickHero0BgFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        isSubmitting={isUploading}
        defaultFileName="services-hero.jpg"
        title="Upload Services hero background"
        description="Upload the background image used behind the Services hero."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const url = await uploadAndGetUrl(file, fileName, mimeType);
            setDraft((d) => ({
              ...d,
              servicesHero0BgSrc: url,
              servicesHero0BgAlt: "Services hero background",
            }));
            autosaveHero0(
              { bgSrc: url, bgAlt: "Services hero background" },
              { debounceMs: 0 }
            );
          } finally {
            setIsUploading(false);
          }
        }}
      />

      {/* ---------------------------------- */}
      {/* Booking Terms & Conditions         */}
      {/* ---------------------------------- */}
      <Panel
        title="Booking terms & conditions"
        description="Shown when a customer books — they must tick to agree before confirming. Also published at /pages/booking-tos and linked from the confirmation email."
      >
        <div className="mb-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-900">
          <p className="font-semibold">Write your real policy here.</p>
          <p className="mt-1">
            Cover your cancellation notice period, deposit terms, late arrival
            and missed appointments. Until you replace the starter text, the
            storefront shows a &ldquo;Draft&rdquo; banner on these terms.
          </p>
          <p className="mt-2">
            Type <code className="rounded bg-amber-100 px-1">{"{{storeName}}"}</code>{" "}
            anywhere your business name should appear — it&apos;s filled in
            automatically.
          </p>
        </div>

        <TiptapSimple
          value={draft.bookingTermsHtml}
          onChange={(html) => {
            setDraft((d) => ({ ...d, bookingTermsHtml: html }));
            autosaveBookingTerms(html);
          }}
          // Long debounce suits typing prose, but leaving the field should
          // commit immediately rather than wait it out.
          onBlur={() => flush({ toastOnSuccess: true })}
          showHeading
          minHeightClassName="min-h-[320px]"
          placeholder="Add your booking terms — use H2 for each section heading."
        />
      </Panel>
    </div>
  );
}
