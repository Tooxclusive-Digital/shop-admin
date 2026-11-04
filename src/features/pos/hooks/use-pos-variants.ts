"use client";

import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { useDebounceValue } from "@/shared/hooks/use-debounce";
import { searchPOSVariantsApi } from "../api/pos.api";
import { POSVariant } from "../types/pos.type";

const LIMIT = 500;

const sameCode = (a: string | null | undefined, code: string) =>
  !!a && a.trim().toLowerCase() === code.toLowerCase();

/**
 * Product grid data for the POS till. Scoped to a single location (not
 * summed across the store like the general variant search) because the
 * cashier needs to know what's actually sellable from wherever they're
 * standing, and categoryIds come back on every row so the tab bar can
 * filter client-side without a second request per tab.
 *
 * The grid searches once typing pauses: a barcode scanner types a whole
 * code in a few milliseconds, and searching on every character sent a
 * request per character.
 */
export function usePOSVariants(
  storeId: string | null,
  locationId: string | null,
) {
  const axios = useAxiosAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounceValue(search, 200);

  const queryFor = useCallback(
    (term: string) => ({
      queryKey: ["pos", "variants", storeId, locationId, term],
      queryFn: () =>
        searchPOSVariantsApi(axios, {
          storeId: storeId!,
          locationId: locationId!,
          search: term,
          limit: LIMIT,
        }),
      staleTime: 15_000,
    }),
    [axios, storeId, locationId],
  );

  const query = useQuery<POSVariant[]>({
    ...queryFor(debouncedSearch),
    enabled: !!storeId && !!locationId,
  });

  /**
   * The products whose barcode or SKU is exactly `code`, ignoring case:
   * what a scanned label or a typed code means. Uses the grid's own
   * search, so price, stock and the POS listing match tapping the tile.
   * Empty when nothing matches exactly.
   */
  const findByCode = useCallback(
    async (code: string): Promise<POSVariant[]> => {
      const term = code.trim();
      if (!term || !storeId || !locationId) return [];
      const rows = await queryClient.fetchQuery<POSVariant[]>(queryFor(term));
      return rows.filter(
        (v) => sameCode(v.barcode, term) || sameCode(v.sku, term),
      );
    },
    [queryClient, queryFor, storeId, locationId],
  );

  return {
    ...query,
    variants: query.data ?? [],
    search,
    setSearch,
    findByCode,
  };
}
