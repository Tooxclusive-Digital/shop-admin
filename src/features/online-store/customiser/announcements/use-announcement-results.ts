"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { AnnouncementResult } from "./announcements";

/** Views, clicks and code uses for each of the store's announcements. */
export function useAnnouncementResults(storeId: string | null | undefined) {
  const axios = useAxiosAuth();
  return useQuery({
    queryKey: ["storefront-config", "announcement-results", storeId ?? ""],
    enabled: !!storeId,
    staleTime: 60_000,
    queryFn: async (): Promise<AnnouncementResult[]> => {
      const res = await axios.get(
        `/api/storefront-config/admin/stores/${storeId}/announcements/results`,
      );
      return (res.data?.data ?? res.data ?? []) as AnnouncementResult[];
    },
  });
}
