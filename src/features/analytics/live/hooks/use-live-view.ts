"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type LiveStage = "browsing" | "cart" | "checkingOut" | "purchased";

export type LiveView = {
  asOf: string;
  /** A visitor counts as "right now" if seen in this many minutes. */
  windowMinutes: number;
  visitors: number;
  stages: Record<LiveStage, number>;
  pages: { path: string; title: string; visitors: number }[];
  /** Live visitors by city, for the map. Unplaced visitors aren't here. */
  locations: {
    /** ISO 3166-1 alpha-2. */
    country: string;
    region: string | null;
    city: string | null;
    latitude: number | null;
    longitude: number | null;
    visitors: number;
  }[];
  activity: {
    event: "add_to_cart" | "begin_checkout" | "purchase";
    path: string;
    title: string;
    at: string;
    /** Product slug, for add-to-cart. */
    product: string | null;
  }[];
};

/** How often the live view refreshes while the page is open. */
export const LIVE_REFRESH_MS = 15_000;

/**
 * Who is on the website right now. Polls while the tab is visible (React
 * Query pauses refetching in a background tab), so an open Live view is
 * cheap when nobody's looking at it.
 */
export function useLiveView(storeId: string | null, session: Session | null) {
  const axios = useAxiosAuth();
  return useQuery<LiveView>({
    queryKey: ["analytics-live", storeId ?? "all"],
    enabled: !!session?.backendTokens?.accessToken,
    refetchInterval: LIVE_REFRESH_MS,
    refetchIntervalInBackground: false,
    queryFn: async () => {
      const res = await axios.get("/api/analytics/dashboard/live", {
        params: { storeId: storeId ?? undefined },
      });
      return res.data.data ?? res.data;
    },
  });
}
