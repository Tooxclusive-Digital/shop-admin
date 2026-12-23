"use client";

import * as React from "react";
import axios from "axios";
import { useSession } from "next-auth/react";
import {
  MediaLibrary,
  type MediaItem,
} from "@/features/content/files/ui/media-library";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import { AppImage } from "@/shared/ui/app-image";
import { Button } from "@/shared/ui/button";

type SavedImage = { src?: string; alt?: string };

/** One picture: upload it, choose it from the library, or take it away. */
export function ImageField({
  label = "Image (optional)",
  image,
  alt,
  folder,
  tag,
  description,
  onChange,
}: {
  label?: string;
  image?: SavedImage;
  /** What the picture is of, for people who can't see it. */
  alt: string;
  folder: string;
  tag: string;
  description: string;
  /** Called with nothing when the picture is taken away. */
  onChange: (image?: { src: string; alt: string }) => void;
}) {
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [libraryOpen, setLibraryOpen] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);

  return (
    <div className="space-y-2">
      <div className="text-xs font-medium">{label}</div>
      {image?.src ? (
        <div className="h-32 w-full overflow-hidden rounded-lg border bg-muted">
          <AppImage
            width={480}
            height={128}
            src={image.src}
            alt={image.alt || alt}
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          disabled={isUploading}
          onClick={() => setUploadOpen(true)}
        >
          Upload image
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isUploading}
          onClick={() => setLibraryOpen(true)}
        >
          Choose from library
        </Button>
        {image?.src ? (
          <Button type="button" variant="ghost" onClick={() => onChange()}>
            Remove
          </Button>
        ) : null}
      </div>

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={(items: MediaItem[]) => {
          const url = items[0]?.url;
          if (url) onChange({ src: url, alt });
          setLibraryOpen(false);
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        isSubmitting={isUploading}
        defaultFileName={`${tag}.jpg`}
        title="Upload image"
        description={description}
        onUpload={async ({ file, fileName, mimeType }) => {
          setIsUploading(true);
          try {
            const uniqueName = `${Date.now()}-${fileName}`;
            const presignRes = await axios.post<{
              uploads: Array<{ key: string; uploadUrl: string; url: string }>;
            }>("/api/uploads/media-presign", {
              storeId: activeStoreId,
              folder,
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
            if (!putRes.ok) {
              const t = await putRes.text().catch(() => "");
              throw new Error(`S3 upload failed (${putRes.status}) ${t}`);
            }

            const { data: finalized } = await axios.post(
              "/api/uploads/finalize",
              {
                storeId: activeStoreId,
                key: first.key,
                url: first.url,
                fileName: uniqueName,
                mimeType,
                folder,
                tag,
                altText: alt,
              },
            );
            onChange({ src: (finalized?.url ?? first.url) as string, alt });
            setUploadOpen(false);
          } finally {
            setIsUploading(false);
          }
        }}
      />
    </div>
  );
}
