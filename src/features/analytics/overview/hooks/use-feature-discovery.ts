"use client";

import { useQuery } from "@tanstack/react-query";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";
import type { FeatureDiscovery } from "../config/discovery-cards";

/** Which features the store has used, for Home's "Do more" cards. */
export function useFeatureDiscovery(storeId: string | null) {
  const { data: session } = useSession();
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  return useQuery<FeatureDiscovery>({
    queryKey: ["dashboard", "feature-discovery", storeId],
    queryFn: async () => {
      const res = await axios.get("/api/dashboard/feature-discovery", {
        params: { storeId },
      });
      return (res.data.data ?? res.data) as FeatureDiscovery;
    },
    enabled: hasToken && !!storeId,
    // A first campaign or quote doesn't need to clear its card the
    // same minute; coming back to Home later is enough.
    staleTime: 5 * 60 * 1000,
  });
}
