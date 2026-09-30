"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AxiosInstance } from "axios";
import type { MediaItem } from "@/features/content/files/ui/media-library";
import {
  type PresignedUpload,
  sanitizeFileName,
  uploadToS3Put,
} from "@/lib/s3-upload";
import { toWebP } from "@/lib/to-webp";

/** A product image as the `/edit` endpoint returns it. */
export type SavedProductImage = {
  id: string;
  url: string;
  position?: number | null;
  fileName?: string | null;
  mimeType?: string | null;
  altText?: string | null;
};

/** One entry of the `images` array the product create/update DTO takes. */
export type ProductImageDto = {
  key?: string;
  url: string;
  fileName?: string;
  mimeType: string;
  altText: string;
  position: number;
};

type LocalImage = {
  /** Present for freshly-dropped files; absent for library picks. */
  file?: File;
  previewUrl: string;
  /** Present when the image was picked from the media library. */
  library?: {
    id: string;
    source: "media" | "product-image";
    fileName: string;
    mimeType: string;
  };
};

export type DisplayImage = {
  src: string;
  isNew: boolean;
  id: string | null;
  localIdx: number;
};

/**
 * The image gallery state the product editors keep inline — saved images,
 * new picks (dropped files or media-library items), and which one is the
 * default — as a hook, so the bundle form gets the same behaviour.
 *
 * The default is a COMBINED index: saved images first (by position), then
 * new ones — the order `resolveImagesDto` submits them in, which is the
 * order the backend picks the default from.
 */
export function useProductImageEditor({
  savedImages,
  savedDefaultIndex,
  maxImages,
  storeId,
  productId,
  axios,
  onSavedImageDeleted,
}: {
  savedImages: SavedProductImage[];
  savedDefaultIndex: number;
  maxImages: number;
  storeId: string | null;
  productId?: string;
  axios: AxiosInstance;
  onSavedImageDeleted?: () => Promise<unknown> | void;
}) {
  const [localImages, setLocalImages] = useState<LocalImage[]>([]);
  // null = keep whatever the server says is the default.
  const [pickedDefault, setPickedDefault] = useState<number | null>(null);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const savedSorted = useMemo(
    () =>
      [...savedImages].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
    [savedImages],
  );

  const displayImages: DisplayImage[] = useMemo(
    () =>
      [
        ...savedSorted.map((s) => ({
          src: s.url,
          isNew: false,
          id: s.id,
          localIdx: -1,
        })),
        ...localImages.map((l, i) => ({
          src: l.previewUrl,
          isNew: true,
          id: null,
          localIdx: i,
        })),
      ].slice(0, maxImages),
    [savedSorted, localImages, maxImages],
  );

  const defaultIndex = Math.min(
    pickedDefault ?? savedDefaultIndex,
    Math.max(displayImages.length - 1, 0),
  );

  const remaining = maxImages - savedSorted.length - localImages.length;

  // Revoke preview URLs only on unmount — revoking on every change would
  // break the previews of images still in the list.
  const localRef = useRef(localImages);
  useEffect(() => {
    localRef.current = localImages;
  }, [localImages]);
  useEffect(
    () => () => {
      localRef.current.forEach(
        (i) => i.file && URL.revokeObjectURL(i.previewUrl),
      );
    },
    [],
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      if (!files.length || remaining <= 0) return;
      // WebP before upload, as the product editors do — a full-size JPEG
      // is about 4x the bytes for no visible difference at render size.
      const converted = await Promise.all(
        files.slice(0, remaining).map((f) => toWebP(f)),
      );
      setLocalImages((prev) => [
        ...prev,
        ...converted.map((file) => ({
          file,
          previewUrl: URL.createObjectURL(file),
        })),
      ]);
    },
    [remaining],
  );

  const addFromLibrary = useCallback(
    (items: MediaItem[]) => {
      if (remaining <= 0) return;
      setLocalImages((prev) => [
        ...prev,
        ...items.slice(0, remaining).map((item) => ({
          previewUrl: item.url,
          library: {
            id: item.id,
            source: item.source ?? ("media" as const),
            fileName: item.fileName,
            mimeType: item.mimeType,
          },
        })),
      ]);
    },
    [remaining],
  );

  // Keep the default on the same picture when an earlier one goes away.
  const shiftDefaultAfterRemoving = (removedIndex: number) => {
    if (removedIndex === defaultIndex) setPickedDefault(0);
    else if (removedIndex < defaultIndex) setPickedDefault(defaultIndex - 1);
  };

  const removeNewImage = (localIdx: number) => {
    const removed = localImages[localIdx];
    if (removed?.file) URL.revokeObjectURL(removed.previewUrl);
    setLocalImages((prev) => prev.filter((_, i) => i !== localIdx));
    shiftDefaultAfterRemoving(savedSorted.length + localIdx);
  };

  const deleteSavedImage = async (imageId: string) => {
    const index = savedSorted.findIndex((s) => s.id === imageId);
    setDeletingImageId(imageId);
    setError(null);
    try {
      await axios.delete(`/api/product-images/${imageId}`);
      shiftDefaultAfterRemoving(index);
      await onSavedImageDeleted?.();
    } catch (e: unknown) {
      const err = e as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      setError(
        err?.response?.data?.message ?? err?.message ?? "Failed to delete image",
      );
    } finally {
      setDeletingImageId(null);
    }
  };

  async function presignUploads(files: File[]) {
    const res = await fetch("/api/uploads/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        count: files.length,
        files: files.map((f) => ({
          fileName: sanitizeFileName(f.name || `upload-${Date.now()}`),
          mimeType: f.type || "image/jpeg",
        })),
        storeId,
        ...(productId ? { productId } : {}),
      }),
    });
    if (!res.ok) throw new Error("Failed to create upload URLs");
    const data = (await res.json()) as { uploads: PresignedUpload[] };
    return data.uploads;
  }

  /**
   * The `images` array to submit, or undefined when nothing new was added
   * (the backend then leaves the saved set alone). Saved images go first:
   * the backend replaces the whole set, so leaving them out would delete
   * them.
   */
  const resolveImagesDto = async (
    altText: string,
  ): Promise<ProductImageDto[] | undefined> => {
    if (!localImages.length) return undefined;

    const savedDto: ProductImageDto[] = savedSorted.map((img, idx) => ({
      url: img.url,
      fileName: img.fileName ?? undefined,
      mimeType: img.mimeType ?? "image/jpeg",
      altText: img.altText ?? altText,
      position: idx,
    }));
    const offset = savedDto.length;

    const fileEntries = localImages
      .map((img, idx) => ({ img, idx }))
      .filter((e) => e.img.file);
    const files = fileEntries.map((e) => e.img.file!);

    const uploads = files.length ? await presignUploads(files) : [];
    if (uploads.length !== files.length) {
      throw new Error("Upload URLs mismatch");
    }
    await Promise.all(
      uploads.map((u, idx) => uploadToS3Put(u.uploadUrl, files[idx])),
    );

    const dtoByIndex: ProductImageDto[] = [];
    fileEntries.forEach((e, i) => {
      dtoByIndex[e.idx] = {
        key: uploads[i].key,
        url: uploads[i].url,
        fileName: sanitizeFileName(files[i].name || `img-${e.idx}.jpg`),
        mimeType: files[i].type || "image/jpeg",
        altText,
        position: offset + e.idx,
      };
    });

    // Library picks are copied server-side into a product-owned key, so
    // deleting the library file later can't break the product.
    await Promise.all(
      localImages
        .map((img, idx) => ({ img, idx }))
        .filter((e) => e.img.library)
        .map(async (e) => {
          const res = await axios.post("/api/media/copy-to-product", {
            id: e.img.library!.id,
            source: e.img.library!.source,
          });
          const copied = res.data?.data ?? res.data;
          dtoByIndex[e.idx] = {
            key: copied.key,
            url: copied.url,
            fileName: copied.fileName ?? e.img.library!.fileName,
            mimeType: copied.mimeType ?? e.img.library!.mimeType,
            altText,
            position: offset + e.idx,
          };
        }),
    );

    return [...savedDto, ...dtoByIndex.filter(Boolean)];
  };

  /** Clears the new picks after a save; the refetched product has them. */
  const reset = () => {
    localImages.forEach((i) => i.file && URL.revokeObjectURL(i.previewUrl));
    setLocalImages([]);
    setPickedDefault(null);
  };

  return {
    displayImages,
    defaultIndex,
    /** True when the merchant picked a different default than the saved one. */
    defaultChanged: pickedDefault !== null,
    hasNewImages: localImages.length > 0,
    canAddMore: remaining > 0,
    maxImages,
    deletingImageId,
    error,
    addFiles,
    addFromLibrary,
    removeNewImage,
    deleteSavedImage,
    setDefaultIndex: setPickedDefault,
    resolveImagesDto,
    reset,
  };
}

export type ProductImageEditor = ReturnType<typeof useProductImageEditor>;
