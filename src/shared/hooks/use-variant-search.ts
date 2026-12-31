"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import {
  searchStoreVariantsApi,
  VariantSearchRow,
} from "../api/searchStoreVariantsApi";

/**
 * Searches once typing pauses: a barcode scanner types a whole code in a few
 * milliseconds, and searching on every character sent a request for each.
 * Until then there are no options, so a scanner's Enter can't pick from the
 * list before last.
 */
export function useVariantSearch(
  storeId?: string | null,
  requireStock?: boolean,
  locationId?: string | null,
) {
  const axios = useAxiosAuth();
  const [search, setSearch] = useState("");
  const settledSearch = useDebounceValue(search, 200);
  const isTyping = search !== settledSearch;

  const query = useQuery<VariantSearchRow[]>({
    queryKey: [
      "variants",
      "store",
      storeId,
      "location",
      locationId ?? null,
      "search",
      settledSearch,
      requireStock,
    ],
    enabled: !!storeId,
    queryFn: () =>
      searchStoreVariantsApi(axios, {
        storeId: storeId!,
        locationId: locationId ?? undefined,
        search: settledSearch,
        limit: 500,
        requireStock,
      }),
  });

  const options = useMemo(
    () =>
      (isTyping ? [] : (query.data ?? [])).map((v) => ({
        id: v.id,
        title: v.title,
        sku: v.sku ?? null,
        productName: v.productName ?? null,
        suggestedUnitPrice: v.suggestedUnitPrice ?? null,
        imageUrl: v.imageUrl ?? null,
        available: v.available ?? 0,
        label: `${v.productName ?? "Product"} • ${v.title}${
          v.sku ? ` • ${v.sku}` : ""
        }${!requireStock ? ` • ${v.available ?? 0} in stock` : ""}`,
      })),
    [isTyping, query.data, requireStock],
  );

  return {
    ...query,
    isLoading: query.isLoading || isTyping,
    search,
    setSearch,
    options,
  };
}
