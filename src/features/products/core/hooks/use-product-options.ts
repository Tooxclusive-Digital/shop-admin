"use client";

import { useSession } from "next-auth/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  createOptionApi,
  createOptionValueApi,
  updateOptionValueApi,
  fetchProductOptions,
  generateVariantsApi,
  ProductOption,
} from "../api/product-options.api";

export function useProductOptions(productId: string) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  const queryKey = ["product-options", productId];

  // Options and variants now sit on one page, so a stale variants table
  // is visible the moment an option changes — it used to be a tab away.
  // Both keys are refreshed together rather than leaving the merchant
  // looking at rows that no longer match the options above them.
  const variantsKey = ["product-variants", productId];
  const invalidateBoth = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey }),
      qc.invalidateQueries({ queryKey: variantsKey }),
    ]);
  };

  const optionsQuery = useQuery<ProductOption[]>({
    queryKey,
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchProductOptions(axios, productId),
  });

  const createOption = useMutation({
    mutationFn: (payload: { name: string; position?: number }) =>
      createOptionApi(axios, productId, payload),
    onSuccess: invalidateBoth,
  });

  const createOptionValue = useMutation({
    mutationFn: (args: {
      optionId: string;
      value: string;
      position?: number;
      /** Palette colour backing this value. Colour options only. */
      productColorId?: string;
    }) =>
      createOptionValueApi(axios, args.optionId, {
        value: args.value,
        position: args.position,
        productColorId: args.productColorId,
      }),
    onSuccess: invalidateBoth,
  });

  /**
   * Mapping an existing value to a palette colour.
   *
   * Products created before the palette existed have
   * productColorId = null, so their swatches still come from the
   * storefront's name-guessing. This is how they get corrected without
   * deleting and re-adding the value.
   */
  const updateOptionValue = useMutation({
    mutationFn: (args: {
      valueId: string;
      value?: string;
      position?: number;
      productColorId?: string | null;
    }) =>
      updateOptionValueApi(axios, args.valueId, {
        value: args.value,
        position: args.position,
        productColorId: args.productColorId,
      }),
    onSuccess: invalidateBoth,
  });

  const generateVariants = useMutation({
    mutationFn: () => generateVariantsApi(axios, productId),
    onSuccess: invalidateBoth,
  });

  return {
    options: optionsQuery.data ?? [],
    isLoading: optionsQuery.isLoading,
    refetch: optionsQuery.refetch,

    createOption,
    createOptionValue,
    updateOptionValue,
    generateVariants,
  };
}
