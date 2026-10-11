"use client";

import { useState } from "react";
import axios from "axios";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import type { MediaItem } from "@/features/content/files/ui/media-library";

type PresignResp = {
  uploads: Array<{ key: string; uploadUrl: string; url: string }>;
};

type FinalizeResp = { id: string; url: string };

export type MediaRow = { id: string; url: string };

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

/**
 * Turns an upload, or a pick from the media library, into a media row.
 *
 * A service's photos and a staff member's photo are real foreign keys to
 * the media table, so unlike uploads that only hand back a URL, this
 * returns the finalised row's id with its URL. A library pick of a
 * product image (stored in its own table, so its id isn't a media id) is
 * copied into a media row first, as category-upsert-client.tsx does.
 */
export function useMediaRowUpload({
  folder,
  tag,
}: {
  folder: string;
  tag: string;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const { activeStoreId } = useStoreScope();

  const finalize = async (body: {
    key: string;
    url: string;
    fileName: string;
    mimeType: string;
  }): Promise<MediaRow> => {
    const finalized = await axios.post<FinalizeResp>("/api/uploads/finalize", {
      storeId: activeStoreId,
      folder,
      tag,
      ...body,
    });
    return { id: finalized.data.id, url: finalized.data.url };
  };

  const uploadFile = async ({
    file,
    fileName,
    mimeType,
  }: {
    file: File;
    fileName: string;
    mimeType: string;
  }): Promise<MediaRow> => {
    setIsUploading(true);
    try {
      const presign = await axios.post<PresignResp>(
        "/api/uploads/media-presign",
        { storeId: activeStoreId, folder, files: [{ fileName, mimeType }] },
      );
      const first = presign.data.uploads?.[0];
      if (!first) throw new Error("No presigned upload returned");

      await putToS3(first.uploadUrl, file);
      return await finalize({
        key: first.key,
        url: first.url,
        fileName,
        mimeType,
      });
    } finally {
      setIsUploading(false);
    }
  };

  const fromLibrary = async (items: MediaItem[]): Promise<MediaRow[]> => {
    setIsUploading(true);
    try {
      const rows: MediaRow[] = [];
      for (const item of items) {
        if (item.source !== "product-image") {
          rows.push({ id: item.id, url: item.url });
          continue;
        }
        const copied = await axios.post("/api/uploads/copy-to-product", {
          id: item.id,
          source: "product-image",
        });
        const c = copied.data?.data ?? copied.data;
        rows.push(
          await finalize({
            key: c.key,
            url: c.url,
            fileName: c.fileName ?? item.fileName,
            mimeType: c.mimeType ?? item.mimeType,
          }),
        );
      }
      return rows;
    } finally {
      setIsUploading(false);
    }
  };

  return { uploadFile, fromLibrary, isUploading };
}
