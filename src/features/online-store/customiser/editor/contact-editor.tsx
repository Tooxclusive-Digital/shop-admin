"use client";

/* eslint-disable @typescript-eslint/no-explicit-any */
import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import type { DraftState } from "../types/customiser.type";
import type { ResolvedStorefrontConfig } from "../types/storefront-config.types";
import { LabeledInput, Panel, useFieldFocus } from "../helpers/helpers";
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

/**
 * Helpers
 */
function normalizeInstagramHandle(value: string) {
  return value
    .replace(/^https?:\/\/(www\.)?instagram\.com\//, "")
    .replace(/^@/, "@");
}

function instagramHrefFromHandle(handle: string) {
  const clean = handle.replace(/^@/, "");
  return clean ? `https://www.instagram.com/${clean}` : "";
}

function mapEmbedUrlFromAddress(address: string) {
  if (!address?.trim()) return "";
  return (
    "https://www.google.com/maps?q=" +
    encodeURIComponent(address) +
    "&output=embed"
  );
}

export function ContactEditor({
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

  function autosaveContact(overrides?: {
    phone?: string;
    email?: string;
    address?: string;
    instagram?: string;
  }) {
    const phone = overrides?.phone ?? draft.contactPhone;
    const email = overrides?.email ?? draft.contactEmail;
    const address = overrides?.address ?? draft.contactAddress;
    const instagram = overrides?.instagram ?? draft.contactInstagram;

    const nextInfo = {
      phone: phone ? [phone] : [],
      email: email ? [email] : [],
      address,
      social: instagram
        ? [
            {
              platform: "instagram",
              handle: normalizeInstagramHandle(instagram),
              href: instagramHrefFromHandle(instagram),
            },
          ]
        : [],
    };

    const prevSections = resolved?.pages?.contact?.sections ?? [];
    const nextSections = [...prevSections];

    if (nextSections[1]) {
      const prev = nextSections[1];

      nextSections[1] = {
        ...prev,
        info: nextInfo,
        layout: {
          ...(prev.layout ?? {}),
          map: {
            ...(prev.layout as any)?.map,
            embedUrl: mapEmbedUrlFromAddress(address),
          },
        },
      };
    }

    autosave(
      {
        pages: {
          ...resolved.pages,
          contact: {
            ...resolved.pages?.contact,
            sections: nextSections,
          },
        },
      },
      { debounceMs: 800 }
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
    const prevSections = resolved?.pages?.contact?.sections ?? [];
    const nextSections = [...prevSections];
    const prev = nextSections[0] ?? {};

    nextSections[0] = {
      ...prev,
      content: {
        ...(prev as any)?.content,
        title: overrides?.title ?? draft.contactHero0Title,
        description: overrides?.description ?? draft.contactHero0Description,
      },
      background: {
        ...(prev as any)?.background,
        image: {
          src: overrides?.bgSrc ?? draft.contactHero0BgSrc,
          alt: overrides?.bgAlt ?? draft.contactHero0BgAlt,
        },
      },
    };

    autosave(
      {
        pages: {
          ...resolved.pages,
          contact: {
            ...resolved.pages?.contact,
            sections: nextSections,
          },
        },
      },
      { debounceMs: opts?.debounceMs ?? 800 }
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
      folder: "contact",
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
      folder: "contact",
      tag: "contact-image",
      altText: "Contact page image",
    });

    return (finalized?.url ?? first.url) as string;
  }

  const pickHero0BgFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({
      ...d,
      contactHero0BgSrc: url,
      contactHero0BgAlt: "Contact hero background",
    }));
    autosaveHero0(
      { bgSrc: url, bgAlt: "Contact hero background" },
      { debounceMs: 0 }
    );
    flush({ toastOnSuccess: true });
  };

  return (
    <div className="space-y-10">
      {/* ---------------------------------- */}
      {/* Contact Hero (index 0)             */}
      {/* ---------------------------------- */}
      <Panel title="Contact hero" description="Top section on the Contact page.">
        <LabeledInput
          label="Title"
          value={draft.contactHero0Title}
          onChange={(v) => {
            setDraft((d) => ({ ...d, contactHero0Title: v }));
            autosaveHero0({ title: v });
          }}
          fieldId="contact.hero0.title"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        <LabeledInput
          label="Description"
          value={draft.contactHero0Description}
          onChange={(v) => {
            setDraft((d) => ({ ...d, contactHero0Description: v }));
            autosaveHero0({ description: v });
          }}
          fieldId="contact.hero0.description"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />

        {/* Preview */}
        {draft.contactHero0BgSrc ? (
          <div className="relative mb-3 h-40 w-full overflow-hidden rounded-lg border bg-muted">
            <AppImage
              fill
              sizes="400px"
              src={draft.contactHero0BgSrc}
              alt={draft.contactHero0BgAlt || "Contact hero background"}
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
        defaultFileName="contact-hero.jpg"
        title="Upload Contact hero background"
        description="Upload the background image used behind the Contact hero."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const url = await uploadAndGetUrl(file, fileName, mimeType);
            setDraft((d) => ({
              ...d,
              contactHero0BgSrc: url,
              contactHero0BgAlt: "Contact hero background",
            }));
            autosaveHero0(
              { bgSrc: url, bgAlt: "Contact hero background" },
              { debounceMs: 0 }
            );
          } finally {
            setIsUploading(false);
          }
        }}
      />

      <Panel
        title="Contact details"
        description="How customers can reach you. Used on the Contact page and map."
      >
      <LabeledInput
        label="Phone"
        value={draft.contactPhone}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactPhone: v }));
          autosaveContact({ phone: v });
        }}
        placeholder="+234 816 529 5314"
      />

      <LabeledInput
        label="Email"
        value={draft.contactEmail}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactEmail: v }));
          autosaveContact({ email: v });
        }}
        placeholder="info@yourcompany.com"
      />

      <LabeledInput
        label="Address"
        value={draft.contactAddress}
        onChange={(v) => {
          setDraft((d) => ({ ...d, contactAddress: v }));
          autosaveContact({ address: v });
        }}
        placeholder="Plot 8, Omorinre Johnson Street, Lekki Phase 1, Lagos"
      />

      <LabeledInput
        label="Instagram"
        value={draft.contactInstagram}
        onChange={(v) => {
          const normalized = normalizeInstagramHandle(v);
          setDraft((d) => ({
            ...d,
            contactInstagram: normalized,
          }));
          autosaveContact({ instagram: normalized });
        }}
        placeholder="@yourcompany"
      />
      </Panel>
    </div>
  );
}
