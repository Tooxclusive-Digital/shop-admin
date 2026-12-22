"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session } from "next-auth";
import type { AxiosError, AxiosInstance } from "axios";
import { toast } from "sonner";
import type {
  LoyaltyBalance,
  LoyaltyLedgerEntry,
  LoyaltySettings,
  TopCustomer,
} from "../types/loyalty.types";

export function useGetLoyaltySettings(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["loyalty", "settings"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<LoyaltySettings | null> => {
      const res = await axios.get("/api/admin/loyalty/settings");
      return res.data.data ?? null;
    },
  });
}

export function useUpsertLoyaltySettings(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: Partial<LoyaltySettings>) => {
      const res = await axios.put("/api/admin/loyalty/settings", dto);
      return res.data.data as LoyaltySettings;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loyalty", "settings"] });
      toast.success("Loyalty settings saved");
    },
    onError: () => toast.error("Failed to save settings"),
  });
}

export function useGetTopCustomers(
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["loyalty", "top-customers"],
    enabled: !!session?.backendTokens?.accessToken,
    queryFn: async (): Promise<TopCustomer[]> => {
      const res = await axios.get("/api/admin/loyalty/top-customers");
      return res.data.data ?? [];
    },
  });
}

export function useGetCustomerBalance(
  customerId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["loyalty", "balance", customerId],
    enabled: !!session?.backendTokens?.accessToken && !!customerId,
    queryFn: async (): Promise<LoyaltyBalance> => {
      const res = await axios.get(
        `/api/admin/loyalty/customers/${customerId}/balance`,
      );
      return res.data.data;
    },
  });
}

export function useGetCustomerLedger(
  customerId: string | null,
  session: Session | null,
  axios: AxiosInstance,
) {
  return useQuery({
    queryKey: ["loyalty", "ledger", customerId],
    enabled: !!session?.backendTokens?.accessToken && !!customerId,
    queryFn: async (): Promise<LoyaltyLedgerEntry[]> => {
      const res = await axios.get(
        `/api/admin/loyalty/customers/${customerId}/ledger`,
      );
      return res.data.data ?? [];
    },
  });
}

export function useRedeemLoyaltyPoints(axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: {
      customerId: string;
      orderId: string;
      points: number;
    }) => {
      try {
        const res = await axios.post("/api/admin/loyalty/redeem", dto);
        return res.data.data as { pointsRedeemed: number; discountMinor: number };
      } catch (e) {
        const err = e as AxiosError<{
          error?: { message?: string };
          message?: string;
        }>;
        throw new Error(
          err.response?.data?.error?.message ??
            err.response?.data?.message ??
            err.message,
        );
      }
    },
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ["loyalty", "balance", vars.customerId] });
      qc.invalidateQueries({ queryKey: ["orders"] });
      toast.success("Loyalty discount applied");
    },
  });
}

export function useAdjustPoints(customerId: string, axios: AxiosInstance) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dto: { delta: number; note: string }) => {
      const res = await axios.post(
        `/api/admin/loyalty/customers/${customerId}/adjust`,
        dto,
      );
      return res.data.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loyalty", "balance", customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "ledger", customerId] });
      qc.invalidateQueries({ queryKey: ["loyalty", "top-customers"] });
      toast.success("Points adjusted");
    },
    onError: () => toast.error("Failed to adjust points"),
  });
}
