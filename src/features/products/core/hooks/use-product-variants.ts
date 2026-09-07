"use client";

import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  bulkAssignImageApi,
  fetchVariants,
  ProductVariant,
  updateVariantApi,
} from "../api/product-variants.api";

export function useProductVariants(productId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  // ["product-variants", productId] — the comma used to sit inside the
  // string, so the key was one segment named "product-variants, products"
  // and every invalidate elsewhere silently matched nothing.
  const queryKey = ["product-variants", productId];

  const variantsQuery = useQuery<ProductVariant[]>({
    queryKey,
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchVariants(axios, productId),
  });

  const updateVariant = useMutation({
    mutationFn: (args: {
      variantId: string;
      payload: Partial<ProductVariant> & { existingImageId?: string };
    }) => updateVariantApi(axios, args.variantId, args.payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
    },
  });

  const bulkAssignImage = useMutation({
    mutationFn: (payload: { imageId: string; optionValue: string }) =>
      bulkAssignImageApi(axios, productId, payload),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
    },
  });

  const deleteVariant = useMutation({
    mutationFn: async (variantId: string) => {
      await axios.delete(`/api/catalog/variants/${variantId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey });
    },
  });

  return {
    deleteVariant,
    variants: variantsQuery.data ?? [],
    isLoading: variantsQuery.isLoading,
    refetch: variantsQuery.refetch,
    updateVariant,
    bulkAssignImage,
  };
}
