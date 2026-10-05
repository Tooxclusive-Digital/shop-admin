"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosInstance } from "axios";
import { isAxiosError } from "axios";
import type {
  PayoutDetail,
  PayoutList,
  PendingPayout,
} from "../types/payout.type";
import type { WalletOverview } from "../types/wallet.type";

export function isNotFoundError(err: unknown) {
  return isAxiosError(err) && err.response?.status === 404;
}

// Every attempt reaches Paystack, so a 4xx (not found, no access) is final; anything else gets one retry.
function retryOnce(failureCount: number, err: unknown) {
  const status = isAxiosError(err) ? err.response?.status : undefined;
  if (status && status >= 400 && status < 500) return false;
  return failureCount < 1;
}

export function useGetPendingPayouts(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "payouts", "pending"],
    enabled: !!session?.backendTokens?.accessToken,
    retry: retryOnce,
    queryFn: async (): Promise<PendingPayout> => {
      const res = await axios.get("/api/payouts/pending");
      return res.data.data;
    },
  });
}

export function useGetPayouts(
  range: { from: string; to: string },
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "payouts", "list", range.from, range.to],
    enabled: !!session?.backendTokens?.accessToken,
    placeholderData: (prev) => prev,
    retry: retryOnce,
    queryFn: async (): Promise<PayoutList> => {
      const res = await axios.get("/api/payouts", { params: range });
      return res.data.data;
    },
  });
}

export function useGetPayout(
  payoutId: string,
  date: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["billing", "payouts", "detail", payoutId, date],
    enabled: !!session?.backendTokens?.accessToken && !!date,
    retry: retryOnce,
    queryFn: async (): Promise<PayoutDetail> => {
      const res = await axios.get(`/api/payouts/${payoutId}`, {
        params: { date },
      });
      return res.data.data;
    },
  });
}

/** What SalesCenta owes for international sales, and its payouts. */
export function useGetWallet(session: Session | null, axios: AxiosInstance) {
  return useQuery({
    queryKey: ["billing", "wallet"],
    enabled: !!session?.backendTokens?.accessToken,
    retry: retryOnce,
    queryFn: async (): Promise<WalletOverview> => {
      const res = await axios.get("/api/wallet");
      return res.data.data;
    },
  });
}
