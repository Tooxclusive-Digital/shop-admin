"use client";

import { useState } from "react";
import { Button } from "@/shared/ui/button";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { ImageIcon, X } from "lucide-react";
import axios from "axios";
import { cn } from "@/lib/utils";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { MediaLibrary, type MediaItem } from "@/features/content/files/ui/media-library";
import { useSession } from "next-auth/react";

type PresignResp = {
  uploads: Array<{ key: string; uploadUrl: string; url: string }>;
};

type FinalizeResp = { id: string; url: string };

async function putToS3(uploadUrl: string, file: File) {
  const res = await fetch(uploadUrl, {
    method: "PUT",
    body: file,
    headers: { "Content-Type": file.type || "application/octet-stream" },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`S3 upload failed (${res.status}) ${text}`);
  }
}

type Props = {
  imageUrl?: string | null;
  onChange: (image: { id: string; url: string } | null) => void;
};

// services.imageId is a real FK to the media table, so — unlike
// CampaignImageUpload, which only ever hands back a URL — this tracks and
// returns the finalized media row's id alongside the preview URL.
export function ServiceImageUpload({ imageUrl, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { activeStoreId } = useStoreScope();
  const { data: session } = useSession();

  const handleUpload = async ({
    file,
    fileName,
    mimeType,
  }: {
    file: File;
    fileName: string;
    mimeType: string;
  }) => {
    setIsUploading(true);
    try {
      const presign = await axios.post<PresignResp>(
        "/api/uploads/media-presign",
        {
          storeId: activeStoreId,
          folder: "services",
          files: [{ fileName, mimeType }],
        },
      );

      const first = presign.data.uploads?.[0];
      if (!first) throw new Error("No presigned upload returned");

      await putToS3(first.uploadUrl, file);

      const finalized = await axios.post<FinalizeResp>(
        "/api/uploads/finalize",
        {
          storeId: activeStoreId,
          key: first.key,
          url: first.url,
          fileName,
          mimeType,
          folder: "services",
          tag: "service-image",
        },
      );

      onChange({ id: finalized.data.id, url: finalized.data.url });
      setOpen(false);
    } catch (err) {
      console.error("Upload failed", err);
      throw err;
    } finally {
      setIsUploading(false);
    }
  };

  // A library pick is either a real media row (id already usable directly)
  // or a product image (source: "product-image") — those live in a
  // separate table, so their id isn't a valid media.id. services.imageId
  // is a real FK to media, so a product-image pick needs copying into its
  // own media row first (mirrors category-upsert-client.tsx's pickFromLibrary).
  const handlePickFromLibrary = async (items: MediaItem[]) => {
    const item = items[0];
    if (!item) return;

    if (item.source !== "product-image") {
      onChange({ id: item.id, url: item.url });
      return;
    }

    setIsUploading(true);
    try {
      const copied = await axios.post("/api/uploads/copy-to-product", {
        id: item.id,
        source: "product-image",
      });
      const c = copied.data?.data ?? copied.data;

      const finalized = await axios.post<FinalizeResp>(
        "/api/uploads/finalize",
        {
          storeId: activeStoreId,
          key: c.key,
          url: c.url,
          fileName: c.fileName ?? item.fileName,
          mimeType: c.mimeType ?? item.mimeType,
          folder: "services",
          tag: "service-image",
        },
      );

      onChange({ id: finalized.data.id, url: finalized.data.url });
    } catch (err) {
      console.error("Could not use that image", err);
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <>
      <div className="space-y-2">
        {imageUrl ? (
          <div className="relative w-full h-40 overflow-hidden rounded-lg border bg-muted/30">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={imageUrl}
              alt="Service"
              className="w-full h-full object-cover"
            />
            <button
              type="button"
              onClick={() => onChange(null)}
              className="absolute top-2 right-2 h-6 w-6 rounded-full
                bg-background/80 flex items-center justify-center
                hover:bg-background shadow"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(
              "w-full h-40 rounded-lg border border-dashed flex flex-col",
              "items-center justify-center gap-2 text-muted-foreground",
              "hover:border-primary hover:text-primary transition-colors",
            )}
          >
            <ImageIcon className="h-6 w-6" />
            <span className="text-xs">Upload image</span>
          </button>
        )}

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOpen(true)}
            disabled={isUploading}
            className="flex-1"
          >
            {isUploading
              ? "Uploading..."
              : imageUrl
                ? "Replace image"
                : "Upload image"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLibraryOpen(true)}
            disabled={isUploading}
            className="flex-1"
          >
            Choose from library
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Use a landscape (rectangular) photo for best results — the
          storefront crops to a wide frame, so a tall portrait shot may lose
          the top or bottom.
        </p>
      </div>

      <UploadImageModal
        open={open}
        onClose={() => setOpen(false)}
        title="Upload service image"
        description="Upload a landscape (rectangular) image for this service — it displays best in a wide frame on the storefront."
        onUpload={handleUpload}
        isSubmitting={isUploading}
      />

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={handlePickFromLibrary}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </>
  );
}
