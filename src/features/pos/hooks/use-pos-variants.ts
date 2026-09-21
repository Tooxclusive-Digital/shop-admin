"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import { searchPOSVariantsApi } from "../api/pos.api";
import { POSVariant } from "../types/pos.type";

/**
 * Product grid data for the POS till. Scoped to a single location (not
 * summed across the store like the general variant search) because the
 * cashier needs to know what's actually sellable from wherever they're
 * standing, and categoryIds come back on every row so the tab bar can
 * filter client-side without a second request per tab.
 */
export function usePOSVariants(
  storeId: string | null,
  locationId: string | null,
) {
  const axios = useAxiosAuth();
  const [search, setSearch] = useState("");

  const query = useQuery<POSVariant[]>({
    queryKey: ["pos", "variants", storeId, locationId, search],
    enabled: !!storeId && !!locationId,
    queryFn: () =>
      searchPOSVariantsApi(axios, {
        storeId: storeId!,
        locationId: locationId!,
        search,
        limit: 500,
      }),
    staleTime: 15_000,
  });

  return { ...query, variants: query.data ?? [], search, setSearch };
}
