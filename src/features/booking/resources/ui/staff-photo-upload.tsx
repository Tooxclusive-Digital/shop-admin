"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { UserRound } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { MediaLibrary } from "@/features/content/files/ui/media-library";
import {
  useMediaRowUpload,
  type MediaRow,
} from "@/features/booking/services/hooks/use-media-row-upload";

/**
 * A staff member's photo, shown on the storefront's team section and page
 * and when a customer chooses who to book with. Portrait, as it's shown.
 */
export function StaffPhotoUpload({
  photo,
  onChange,
  disabled,
}: {
  photo: MediaRow | null;
  onChange: (photo: MediaRow | null) => void;
  disabled?: boolean;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const { data: session } = useSession();
  const { uploadFile, fromLibrary, isUploading } = useMediaRowUpload({
    folder: "staff",
    tag: "staff-photo",
  });
  const busy = disabled || isUploading;

  return (
    <>
      <div className="flex items-start gap-4">
        <div className="flex aspect-3/4 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted/30">
          {photo ? (
            <AppImage
              width={96}
              height={128}
              src={photo.url}
              alt="Staff photo"
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound className="h-8 w-8 text-muted-foreground" />
          )}
        </div>
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUploadOpen(true)}
              disabled={busy}
            >
              {isUploading
                ? "Uploading..."
                : photo
                  ? "Replace photo"
                  : "Upload photo"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setLibraryOpen(true)}
              disabled={busy}
            >
              Choose from library
            </Button>
            {photo ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => onChange(null)}
                disabled={busy}
              >
                Remove
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            A portrait works best. Without one, their initials are shown.
          </p>
        </div>
      </div>

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload staff photo"
        description="A portrait photo of this staff member."
        onUpload={async (payload) => {
          onChange(await uploadFile(payload));
          setUploadOpen(false);
        }}
        isSubmitting={isUploading}
      />

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={async (items) => {
          try {
            const [first] = await fromLibrary(items.slice(0, 1));
            if (first) onChange(first);
          } catch (err) {
            console.error("Could not use that photo", err);
          }
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        session={session}
      />
    </>
  );
}
