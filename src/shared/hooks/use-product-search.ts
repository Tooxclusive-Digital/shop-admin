"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type ProductSearchOption = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  stock: number;
};

export function useProductSearch(storeId?: string | null) {
  const axios = useAxiosAuth();
  const [search, setSearch] = useState("");

  const query = useQuery({
    queryKey: ["products", "search", storeId, search],
    enabled: !!storeId,
    queryFn: async () => {
      const res = await axios.get("/api/catalog/products/admin", {
        params: { storeId, search, limit: 50, status: "active" },
      });
      const payload = res.data.data ?? res.data;
      return (payload?.items ?? payload ?? []) as Array<{
        id: string;
        name: string;
        slug: string;
        imageUrl: string | null;
        stock: number;
      }>;
    },
  });

  // Note: a bundle can't contain another bundle as a component, but the
  // list endpoint doesn't expose productType — the backend rejects that
  // case explicitly (with a clear error) when components are saved.
  const options: ProductSearchOption[] = useMemo(
    () =>
      (query.data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        imageUrl: p.imageUrl ?? null,
        stock: p.stock ?? 0,
      })),
    [query.data],
  );

  return { ...query, search, setSearch, options };
}
