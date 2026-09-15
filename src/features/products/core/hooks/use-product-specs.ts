"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import {
  fetchProductSpecs,
  replaceProductSpecs,
} from "../api/product-specs.api";
import type { ProductSpec, ProductSpecInput } from "../types/product-spec.type";

export function useProductSpecs(productId?: string) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const qc = useQueryClient();

  const queryKey = ["product-specs", productId];

  const query = useQuery<ProductSpec[]>({
    queryKey,
    // A product being created has no id yet, so there is nothing to fetch.
    enabled: !!session?.backendTokens?.accessToken && !!productId,
    queryFn: () => fetchProductSpecs(axios, productId!),
  });

  const save = useMutation({
    mutationFn: (specs: ProductSpecInput[]) =>
      replaceProductSpecs(axios, productId!, specs),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey });
      // The storefront renders spec blocks from this, and the product
      // payload carries them, so the product caches are stale too.
      await qc.invalidateQueries({ queryKey: ["products"] });
    },
  });

  return {
    specs: query.data ?? [],
    isLoading: query.isLoading,
    save,
  };
}
