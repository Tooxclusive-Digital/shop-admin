"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { WalletOverview } from "../types/wallet.type";
import type { DateRange } from "../config/wallet-range";

/**
 * What SalesCenta owes for international sales, its payouts, and where they
 * go. Entries and payouts are those in the range; balances are all-time.
 */
export function useGetWallet(
  range: DateRange,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "wallet", range.from, range.to],
    enabled: !!session?.backendTokens?.accessToken,
    // Keeps the page (and the payout account card) up while a new range loads.
    placeholderData: (prev) => prev,
    queryFn: async (): Promise<WalletOverview> => {
      const res = await axios.get("/api/wallet", { params: range });
      return res.data.data;
    },
  });
}
