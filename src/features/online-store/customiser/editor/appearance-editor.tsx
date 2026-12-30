"use client";

import { AppImage } from "@/shared/ui/app-image";
import * as React from "react";
import { isOwnPicture } from "../helpers/pictures";
import { DraftState } from "../types/customiser.type";
import { LabeledColorInput, Panel, useFieldFocus } from "../helpers/helpers";
import { ResolvedStorefrontConfig } from "../types/storefront-config.types";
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
import { readableOn } from "../helpers/color";
import { isBalogun } from "./theme-parts";

type Props = {
  resolved: ResolvedStorefrontConfig;
  draft: DraftState;
  setDraft: React.Dispatch<React.SetStateAction<DraftState>>;
  /** Where the place it sits in says what it is. */
  untitled?: boolean;
};

/** Colours that read well behind white words, to start from. */
const COLOURS = [
  { name: "Black", hex: "#161616" },
  { name: "Navy", hex: "#1b2450" },
  { name: "Green", hex: "#1f4d3a" },
  { name: "Brown", hex: "#4a2f24" },
  { name: "Clay", hex: "#a5482e" },
  { name: "Plum", hex: "#5b2545" },
];

export function AppearanceEditor(props: Props) {
  return (
    <div className="space-y-8">
      <LogoPanel {...props} />
      <ColourPanel {...props} />
    </div>
  );
}

export function LogoPanel({ resolved, draft, setDraft, untitled }: Props) {
  const { autosave, flush } = useAutosaveDraft();
  const { data: session } = useSession();
  const [libraryOpen, setLibraryOpen] = React.useState(false);

  const pickLogoFromLibrary = (items: MediaItem[]) => {
    const url = items[0]?.url;
    if (!url) return;
    setDraft((d) => ({ ...d, logoUrl: url }));
    autosave(
      {
        theme: {
          assets: { logoUrl: url },
          colors: { light: { primary: draft.primaryColor } }, // preserve
        },
      },
      { debounceMs: 0 },
    );
    flush({ toastOnSuccess: true });
  };
  const { activeStoreId } = useStoreScope();
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);

  return (
    <Panel
      title={untitled ? undefined : "Your logo"}
      description="No logo yet? Your shop’s name shows instead."
    >
      {/* Preview */}
      {isOwnPicture(draft.logoUrl) ? (
        <div className="relative mb-3 h-40 w-full overflow-hidden rounded-xl border bg-muted flex items-center justify-center">
          <AppImage
            width={220}
            height={64}
            src={draft.logoUrl ?? resolved.theme.assets.logoUrl}
            alt="Logo preview"
            className="max-h-16 max-w-[220px] object-contain h-auto w-auto"
          />
        </div>
      ) : (
        <div className="mb-3 h-40 w-full rounded-xl border bg-muted/30 flex items-center justify-center text-xs text-muted-foreground">
          No logo yet
        </div>
      )}

      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => setUploadOpen(true)}
          disabled={isUploading}
        >
          Upload logo
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => setLibraryOpen(true)}
          disabled={isUploading}
        >
          Choose from library
        </Button>
      </div>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={pickLogoFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        isSubmitting={isUploading}
        defaultFileName="logo.png"
        title="Upload logo"
        description="Upload a logo to use across your storefront."
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const uniqueName = `${Date.now()}-${fileName}`;

            // 1) presign
            const presignRes = await axios.post<{
              uploads: Array<{ key: string; uploadUrl: string; url: string }>;
            }>("/api/uploads/media-presign", {
              storeId: activeStoreId,
              folder: "theme",
              files: [{ fileName: uniqueName, mimeType }],
            });

            const first = presignRes.data.uploads?.[0];
            if (!first) throw new Error("No presigned upload returned");

            // 2) PUT to S3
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

            // 3) finalize (creates DB row + size)
            const { data: finalized } = await axios.post(
              "/api/uploads/finalize",
              {
                storeId: activeStoreId,
                key: first.key,
                url: first.url,
                fileName: uniqueName,
                mimeType,
                folder: "theme",
                tag: "storefront-logo",
                altText: "Storefront logo",
              },
            );

            const rawUrl = (finalized?.url ?? first.url) as string;
            const url = `${rawUrl}${
              rawUrl.includes("?") ? "&" : "?"
            }v=${Date.now()}`;

            setDraft((d) => ({ ...d, logoUrl: url }));

            autosave(
              {
                theme: {
                  assets: { logoUrl: url },
                  colors: { light: { primary: draft.primaryColor } }, // preserve
                },
              },
              { debounceMs: 0 },
            );

            flush({ toastOnSuccess: true });
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </Panel>
  );
}

export function ColourPanel({ draft, setDraft, resolved, untitled }: Props) {
  const { autosave } = useAutosaveDraft();
  const { onFocusField, onBlurField } = useFieldFocus(setDraft);
  // Balogun fills its header and its band with the shop's colours, so the
  // words on them have to follow.
  const balogun = isBalogun(resolved.meta?.themeKey);

  const setPrimary = (v: string) => {
    setDraft((d) => ({ ...d, primaryColor: v }));
    const text = balogun ? readableOn(v) : null;
    // Half typed, there is no colour to save yet.
    if (balogun && !text) return;
    autosave(
      {
        theme: {
          colors: {
            light: {
              primary: v,
              ...(text ? { primaryForeground: text } : {}),
            },
          },
          assets: { logoUrl: draft.logoUrl }, // preserve
        },
      },
      { debounceMs: 900 },
    );
  };

  return (
    <Panel
      title={untitled ? undefined : balogun ? "Your colours" : "Your colour"}
      description={
        balogun
          ? "The first fills your header and buttons, the second your opening band and badges. The words on them turn dark or light to stay readable."
          : "Used for your buttons and highlights."
      }
    >
      <div className="flex flex-wrap gap-2.5">
        {COLOURS.map(({ name, hex }) => {
          const on = draft.primaryColor?.toLowerCase() === hex;
          return (
            <button
              key={hex}
              type="button"
              aria-label={name}
              aria-pressed={on}
              onClick={() => setPrimary(hex)}
              className={`size-10 rounded-full border-[3px] border-card ring-1 ${on ? "ring-2 ring-primary" : "ring-border"}`}
              style={{ backgroundColor: hex }}
            />
          );
        })}
      </div>
      <LabeledColorInput
        label={balogun ? "First colour" : "Another colour"}
        value={draft.primaryColor}
        onChange={setPrimary}
        fieldId="theme.primaryColor"
        onFocusField={onFocusField}
        onBlurField={onBlurField}
      />
      {balogun ? (
        <LabeledColorInput
          label="Second colour"
          value={draft.accentColor}
          onChange={(v) => {
            setDraft((d) => ({ ...d, accentColor: v }));
            const text = readableOn(v);
            if (!text) return;
            autosave(
              {
                theme: {
                  colors: { light: { accent: v, accentForeground: text } },
                },
              },
              { debounceMs: 900 },
            );
          }}
          fieldId="theme.accentColor"
          onFocusField={onFocusField}
          onBlurField={onBlurField}
        />
      ) : null}
    </Panel>
  );
}
