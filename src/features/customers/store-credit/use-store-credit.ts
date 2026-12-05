"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AxiosError } from "axios";
import { useSession } from "next-auth/react";
import useAxiosAuth from "@/shared/hooks/use-axios-auth";

export type StoreCreditKind =
  | "return"
  | "dropped_item"
  | "order_reduced"
  | "overpaid"
  | "money_received"
  | "manual"
  | "spent"
  | "spend_reversed"
  | "expired";

export type StoreCreditEntry = {
  id: string;
  amountMinor: number;
  currency: string;
  kind: StoreCreditKind;
  orderId: string | null;
  orderNumber: string | null;
  returnId: string | null;
  paymentId: string | null;
  paymentMethod: string | null;
  note: string | null;
  createdByName: string | null;
  createdAt: string;
};

export type StoreCreditHistory = {
  balanceMinor: number;
  currency: string;
  entries: StoreCreditEntry[];
};

export const storeCreditKey = (customerId: string | null | undefined) => [
  "customers",
  "store-credit",
  customerId ?? null,
];

/** A customer's store credit balance and history. Off without a customer;
 * someone who can't read customers just gets nothing (no credit shown). */
/** Credit kinds that move money paid on an order onto the customer's
 * balance, so it no longer counts toward the order. */
const MOVED_OFF_ORDER: StoreCreditKind[] = [
  "overpaid",
  "dropped_item",
  "order_reduced",
];

/**
 * What was paid on an order but has since been kept as the customer's
 * store credit (an item dropped, the order cut below what was paid, a
 * payment for too much). Take it off the order's payments to know what
 * still counts toward it.
 */
export function keptAsCreditMinor(
  entries:
    | { kind: StoreCreditKind; orderId: string | null; amountMinor: number }[]
    | undefined,
  orderId: string,
) {
  return (entries ?? [])
    .filter((e) => e.orderId === orderId && MOVED_OFF_ORDER.includes(e.kind))
    .reduce((sum, e) => sum + e.amountMinor, 0);
}

export function useStoreCredit(customerId: string | null | undefined) {
  const axios = useAxiosAuth();
  const { data: session } = useSession();
  const token = session?.backendTokens?.accessToken;

  return useQuery({
    queryKey: storeCreditKey(customerId),
    enabled: !!customerId && !!token,
    retry: false,
    queryFn: async () => {
      const res = await axios.get(
        `/api/admin/customers/${customerId}/store-credit`,
      );
      const data = res.data.data as StoreCreditHistory;
      return {
        ...data,
        balanceMinor: Number(data.balanceMinor ?? 0),
        entries: (data.entries ?? []).map((e) => ({
          ...e,
          amountMinor: Number(e.amountMinor ?? 0),
        })),
      } satisfies StoreCreditHistory;
    },
  });
}

export type AdjustStoreCreditInput = {
  direction: "add" | "remove";
  amount: number;
  reason: string;
  moneyReceived?: {
    method: "cash" | "bank_transfer" | "pos" | "card_manual" | "other";
    reference?: string;
    receivedAt?: string;
    /** The bank account it went into. */
    bankAccountId?: string;
  };
};

export function useAdjustStoreCredit(customerId: string) {
  const axios = useAxiosAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: AdjustStoreCreditInput) => {
      try {
        const res = await axios.post(
          `/api/admin/customers/${customerId}/store-credit/adjust`,
          input,
        );
        return res.data.data;
      } catch (err) {
        const e = err as AxiosError<{
          message?: string | string[];
          error?: { message?: string };
        }>;
        const msg =
          e.response?.data?.error?.message ?? e.response?.data?.message;
        throw new Error(
          (Array.isArray(msg) ? msg[0] : msg) ?? "Couldn't change the credit.",
        );
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: storeCreditKey(customerId) });
      qc.invalidateQueries({ queryKey: ["customers"] });
      qc.invalidateQueries({ queryKey: ["billing"] });
    },
  });
}
