"use client";

import { useQuery } from "@tanstack/react-query";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type HomeSummary = {
  currency: string | null;

  // Left out when this person's role can't see them.
  grossSalesMinor?: number;
  grossSalesDeltaPct?: number | null;
  fulfilledOrders?: number;
  fulfilledOrdersDeltaPct?: number | null;

  pageViews?: number;
  pageViewsDeltaPct?: number | null;
  visits?: number;
  visitsDeltaPct?: number | null;
  aovMinor?: number;
  aovDeltaPct?: number | null;

  recentOrdersCount?: number;
  ordersOnHoldCount?: number;
  dispatchRequestsCount?: number;
  newQuotesCount?: number;
};

/**
 * Single combined call backing the Overview homepage's summary row and
 * quick-action pills — replaces what used to be separate gross-sales,
 * website-overview, dispatches, and quote-counts requests.
 */
export function useHomeSummary(
  params: {
    from: string;
    to: string;
    storeId: string | null;
    /** Order channels, comma-separated: narrows the sales figures only. */
    channel?: string;
  },
  session?: { backendTokens?: { accessToken?: string } } | null,
) {
  const axios = useAxiosAuth();
  const hasToken = Boolean(session?.backendTokens?.accessToken);

  const normalized = {
    from: params.from,
    to: params.to,
    storeId: params.storeId ?? undefined,
    channel: params.channel || undefined,
  };

  return useQuery<HomeSummary>({
    queryKey: ["dashboard-home-summary", normalized],
    queryFn: async () => {
      const res = await axios.get("/api/dashboard/home-summary", {
        params: normalized,
      });
      return (res.data.data ?? res.data) as HomeSummary;
    },
    enabled:
      hasToken && !!normalized.from && !!normalized.to && !!normalized.storeId,
  });
}
