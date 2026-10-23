"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useStoreScope } from "@/lib/providers/store-scope-provider";
import {
  type PresignedUpload,
  sanitizeFileName,
  uploadToS3Put,
} from "@/lib/s3-upload";
import { toWebP } from "@/lib/to-webp";
import {
  fetchDimensionsImage,
  removeDimensionsImage,
  setDimensionsImage,
} from "../api/product-specs.api";
import type {
  DimensionsImage,
  PendingDimensionsImage,
} from "../types/product-spec.type";

/** The types the backend accepts for a diagram. */
const ACCEPTED = ["image/webp", "image/png", "image/jpeg"];

/**
 * A product's dimensions diagram.
 *
 * `upload` only puts the file in storage, which needs no product, so Add
 * Product can upload before the product exists and attach it after.
 * With a product id, `attach` and `remove` save straight away rather than
 * waiting for "Save specs": the file is already uploaded, so holding it
 * back would only add a step the merchant could forget.
 */
export function useDimensionsImage(productId?: string) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const { activeStoreId } = useStoreScope();
  const qc = useQueryClient();

  const queryKey = ["product-dimensions-image", productId];

  const query = useQuery<DimensionsImage | null>({
    queryKey,
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchDimensionsImage(axios, productId!),
  });

  const invalidate = async () => {
    await qc.invalidateQueries({ queryKey });
    // The storefront product payload carries the diagram, so cached
    // products are stale too.
    await qc.invalidateQueries({ queryKey: ["products"] });
  };

  const upload = useMutation({
    mutationFn: async (picked: File): Promise<PendingDimensionsImage> => {
      // WebP like product photos. SVG and GIF come back unconverted and
      // the backend refuses them, so say so before uploading anything.
      const file = await toWebP(picked);
      if (!ACCEPTED.includes(file.type)) {
        throw new Error("Use a PNG, JPEG or WebP image for the diagram.");
      }

      const res = await fetch("/api/uploads/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          count: 1,
          files: [
            {
              fileName: sanitizeFileName(file.name || "dimensions.webp"),
              mimeType: file.type,
            },
          ],
          storeId: activeStoreId,
          ...(productId ? { productId } : {}),
        }),
      });
      if (!res.ok) throw new Error("Could not start the upload.");
      const { uploads } = (await res.json()) as { uploads: PresignedUpload[] };
      const [target] = uploads;

      await uploadToS3Put(target.uploadUrl, file);
      return { key: target.key, mimeType: file.type, url: target.url };
    },
  });

  const attach = useMutation({
    mutationFn: (uploaded: PendingDimensionsImage) =>
      setDimensionsImage(axios, productId!, {
        key: uploaded.key,
        mimeType: uploaded.mimeType,
      }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: () => removeDimensionsImage(axios, productId!),
    onSuccess: invalidate,
  });

  return {
    image: query.data ?? null,
    isLoading: query.isLoading,
    upload,
    attach,
    remove,
  };
}
