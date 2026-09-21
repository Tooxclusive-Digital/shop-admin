"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { Category } from "@/features/products/categories/types/category.type";

/**
 * Category tabs for the till's product grid. Reuses the existing
 * categories/product_categories tables through the storefront-facing
 * list endpoint — no POS-specific schema needed, per the merchant's own
 * "bring in products with their category, no schema changes" call.
 */
export function usePOSCategories(storeId: string | null) {
  const axios = useAxiosAuth();

  const query = useQuery<Category[]>({
    queryKey: ["pos", "categories", storeId],
    enabled: !!storeId,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/categories", {
        params: { storeId },
      });
      return (res.data?.data ?? res.data ?? []) as Category[];
    },
    staleTime: 60_000,
  });

  return { ...query, categories: query.data ?? [] };
}
