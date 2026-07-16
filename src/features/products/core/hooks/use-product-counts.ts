"use client";

import { useQuery } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";
import type { Session } from "next-auth";

type StatusCountsResponse = {
  all: number;
  byStatus: Record<string, number>;
};

/**
 * Counts for product tabs (All / Active / Archived / Draft).
 * One grouped-count request instead of one per tab.
 */
export function useProductCountsForTabs(
  session: Session | null,
  axios: AxiosInstance,
  args: {
    storeId?: string;
    search?: string;
    categoryId?: string;
  } = {},
) {
  const enabled = !!session?.backendTokens?.accessToken;

  const storeId = args.storeId || undefined;
  const search = args.search?.trim() || undefined;
  const categoryId = args.categoryId || undefined;

  const query = useQuery({
    queryKey: [
      "products",
      "status-counts",
      storeId ?? "all",
      categoryId ?? "all",
      search ?? "",
    ],
    enabled,
    staleTime: 30_000,
    refetchOnWindowFocus: false,
    queryFn: async (): Promise<StatusCountsResponse> => {
      const res = await axios.get("/api/catalog/products/status-counts", {
        params: { storeId, search, categoryId },
      });
      return res.data?.data ?? res.data;
    },
  });

  const byStatus = query.data?.byStatus ?? {};
  const counts: Record<string, number> = {
    all: query.data?.all ?? 0,
    active: byStatus.active ?? 0,
    archived: byStatus.archived ?? 0,
    draft: byStatus.draft ?? 0,
  };

  return {
    counts,
    isLoading: enabled && query.isLoading,
    isError: query.isError,
  };
}
