"use client";

import { AppImage } from "@/shared/ui/app-image";
import { useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { ChevronLeft, ChevronRight, ImagePlus, X } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { UploadImageModal } from "@/features/content/files/ui/upload-image-modal";
import { MediaLibrary } from "@/features/content/files/ui/media-library";
import {
  useMediaRowUpload,
  type MediaRow,
} from "../hooks/use-media-row-upload";

/** Matches the backend's limit. */
export const MAX_SERVICE_PHOTOS = 10;

/**
 * A service's photos, in order. The first is the cover: the one on the
 * menu and in the app, and the first on the service page. The arrows move
 * a photo along; moving one to the front makes it the cover.
 */
export function ServicePhotosUpload({
  photos,
  onChange,
}: {
  photos: MediaRow[];
  onChange: (photos: MediaRow[]) => void;
}) {
  const [uploadOpen, setUploadOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const { data: session } = useSession();
  const { uploadFile, fromLibrary, isUploading } = useMediaRowUpload({
    folder: "services",
    tag: "service-image",
  });

  const room = MAX_SERVICE_PHOTOS - photos.length;

  // Several uploads land one after another, before the parent re-renders
  // with each: add to the latest list, not the one this render saw.
  const latest = useRef(photos);
  useEffect(() => {
    latest.current = photos;
  }, [photos]);
  const add = (rows: MediaRow[]) => {
    const seen = new Set(latest.current.map((p) => p.id));
    const fresh = rows.filter((r) => !seen.has(r.id));
    const next = [...latest.current, ...fresh].slice(0, MAX_SERVICE_PHOTOS);
    latest.current = next;
    onChange(next);
  };

  const move = (from: number, to: number) => {
    if (to < 0 || to >= photos.length) return;
    const next = [...photos];
    const [photo] = next.splice(from, 1);
    next.splice(to, 0, photo);
    onChange(next);
  };

  return (
    <>
      <div className="space-y-3">
        {photos.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.map((photo, i) => (
              <li
                key={photo.id}
                className="group relative aspect-4/3 overflow-hidden rounded-lg border bg-muted/30"
              >
                <AppImage
                  fill
                  sizes="240px"
                  src={photo.url}
                  alt={i === 0 ? "Cover photo" : `Photo ${i + 1}`}
                  className="object-cover"
                />
                {i === 0 ? (
                  <span className="absolute left-2 top-2 rounded-md bg-background/90 px-1.5 py-0.5 text-xs font-medium">
                    Cover
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    onChange(photos.filter((p) => p.id !== photo.id))
                  }
                  aria-label={`Remove photo ${i + 1}`}
                  className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                {photos.length > 1 ? (
                  <div className="absolute bottom-2 right-2 flex gap-1">
                    <button
                      type="button"
                      onClick={() => move(i, i - 1)}
                      disabled={i === 0}
                      aria-label={`Move photo ${i + 1} earlier`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => move(i, i + 1)}
                      disabled={i === photos.length - 1}
                      aria-label={`Move photo ${i + 1} later`}
                      className="flex h-6 w-6 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="flex h-40 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary"
          >
            <ImagePlus className="h-6 w-6" />
            <span className="text-xs">Upload a photo</span>
          </button>
        )}

        {room > 0 ? (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setUploadOpen(true)}
              disabled={isUploading}
              className="flex-1"
            >
              {isUploading ? "Uploading..." : "Upload photo"}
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
        ) : null}

        <p className="text-xs text-muted-foreground">
          Up to {MAX_SERVICE_PHOTOS} photos. The first is the cover, used on the
          menu and at the top of the service page.
        </p>
      </div>

      <UploadImageModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload service photos"
        description="Photos of this service or your work on it."
        multiple
        maxFiles={room}
        onUpload={async (payload) => {
          add([await uploadFile(payload)]);
        }}
        isSubmitting={isUploading}
      />

      <MediaLibrary
        open={libraryOpen}
        onClose={() => setLibraryOpen(false)}
        onSelect={async (items) => {
          try {
            add(await fromLibrary(items.slice(0, room)));
          } catch (err) {
            console.error("Could not use those photos", err);
          }
        }}
        companyId={session?.user?.companyId ?? ""}
        accept="images"
        multiple
        session={session}
      />
    </>
  );
}
