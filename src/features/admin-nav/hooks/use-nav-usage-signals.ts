"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";

// Backs the sidebar's "More tools" demotion (see admin-sidebar.tsx) for the
// sections that had no existing usage signal elsewhere — Reviews/Invoices/
// Blog/Quotes keep their own separate hooks since those already power tab
// counts and badges outside the sidebar, and duplicating that fetch here
// would be wasted work rather than saved work. One call covers the rest so
// the sidebar isn't firing 8 separate requests just to decide what to hide.
export type NavUsageSignals = {
  bundles: boolean;
  barcodes: boolean;
  loyalty: boolean;
  credits: boolean;
  abandonedCarts: boolean;
  paymentLinks: boolean;
  discounts: boolean;
  campaigns: boolean;
};

const EMPTY_SIGNALS: NavUsageSignals = {
  bundles: false,
  barcodes: false,
  loyalty: false,
  credits: false,
  abandonedCarts: false,
  paymentLinks: false,
  discounts: false,
  campaigns: false,
};

export function useNavUsageSignals(
  session: Session | null,
  axios: AxiosInstance,
  storeId: string | null = null,
) {
  const query = useQuery({
    queryKey: ["nav", "usage-signals", storeId],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<NavUsageSignals> => {
      const res = await axios.get("/api/nav/usage-signals", {
        params: storeId ? { storeId } : undefined,
      });
      return res.data.data ?? res.data;
    },
    staleTime: 30_000, // keeps sidebar stable, mirrors the other count hooks
    refetchOnWindowFocus: false,
    retry: false,
  });

  return query.data ?? EMPTY_SIGNALS;
}
