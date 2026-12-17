"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosInstance } from "axios";

const BASE = "/api/payments/admin/stores/paystack-subaccount";

export type PaystackBank = {
  name: string;
  code: string;
  currency: string;
};

export type PaystackSubaccountStatus = {
  /** 'keys' means this merchant is on Enterprise and supplies their own
   * Paystack credentials; 'subaccount' means they settle through ours. */
  model: "subaccount" | "keys";
  connected: boolean;
  /** The bank account Paystack settles to, or null if none chosen. */
  payoutAccountId: string | null;
  subaccountCode: string | null;
  accountName: string | null;
  accountNumber: string | null;
  bankName: string | null;
  percentageCharge: number | null;
  /** Paystack holds a new or newly-changed subaccount's first payout until
   * it verifies the account manually. Charges keep succeeding throughout, so
   * this needs saying plainly or a merchant thinks their money vanished. */
  payoutHoldLikely: boolean;
  detailsChangedAt: string | null;
  readyForCheckout: boolean;
};

export const paystackSubaccountQueryKey = (storeId: string | null) => [
  "payments",
  "paystack-subaccount",
  "status",
  storeId,
];

export function usePaystackSubaccountStatus(
  storeId: string | null,
  axios: AxiosInstance,
  enabled: boolean,
) {
  return useQuery({
    queryKey: paystackSubaccountQueryKey(storeId),
    enabled: enabled && !!storeId,
    queryFn: async (): Promise<PaystackSubaccountStatus> => {
      const res = await axios.get(`${BASE}/status`, { params: { storeId } });
      return (res.data?.data ?? res.data) as PaystackSubaccountStatus;
    },
  });
}

/** Paystack's bank list, for the settlement-account dropdown. */
export function usePaystackBanks(axios: AxiosInstance, enabled: boolean) {
  return useQuery({
    queryKey: ["payments", "paystack-subaccount", "banks"],
    enabled,
    // The list is ~283 entries and effectively static — no reason to refetch
    // it as the merchant moves around the settings page.
    staleTime: 1000 * 60 * 60,
    queryFn: async (): Promise<PaystackBank[]> => {
      const res = await axios.get(`${BASE}/banks`);
      return (res.data?.data ?? res.data ?? []) as PaystackBank[];
    },
  });
}

/**
 * Resolves an account number to the name on the account.
 *
 * Not a validation step — saving validates too — but showing the merchant
 * whose account it is before they commit is the difference between a
 * confident save and a rejected form with no explanation.
 */
export function useResolvePaystackAccount(axios: AxiosInstance) {
  return useMutation({
    mutationFn: async (input: { accountNumber: string; bankCode: string }) => {
      const res = await axios.get(`${BASE}/resolve`, { params: input });
      return (res.data?.data ?? res.data) as {
        accountNumber: string;
        accountName: string | null;
      };
    },
  });
}

export function useSavePaystackSubaccount(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      storeId: string;
      bankCode: string;
      accountNumber: string;
    }) => {
      const res = await axios.post(BASE, input);
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments", "paystack-subaccount"] });
      qc.invalidateQueries({ queryKey: ["payments", "store-methods"] });
    },
  });
}

export function useDisconnectPaystackSubaccount(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (storeId: string) => {
      const res = await axios.post(`${BASE}/disconnect`, { storeId });
      return res.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payments", "paystack-subaccount"] });
      qc.invalidateQueries({ queryKey: ["payments", "store-methods"] });
    },
  });
}
