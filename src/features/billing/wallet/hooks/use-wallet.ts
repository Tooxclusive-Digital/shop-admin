"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import type { WalletOverview } from "../types/wallet.type";

/** What SalesCenta owes for international sales, its payouts, and where they go. */
export function useGetWallet(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: ["billing", "wallet"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<WalletOverview> => {
      const res = await axios.get("/api/wallet");
      return res.data.data;
    },
  });
}
